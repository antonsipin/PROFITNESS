import { Injectable, ServiceUnavailableException, UnauthorizedException } from '@nestjs/common'
import { JwtService } from '@nestjs/jwt'
import * as bcrypt from 'bcryptjs'
import { randomUUID } from 'node:crypto'
import { PrismaService } from '../infrastructure/prisma.service'
import { AUTH_TOKEN_TTL, DEFAULT_API_PUBLIC_URL, OAUTH_ENDPOINTS, OAUTH_PROVIDER_CONFIG_KEYS, PASSWORD_HASH_ROUNDS } from '../../constants'
import { BACKEND_ERRORS } from '../../errors'
import { BACKEND_TEXT } from '../../text.constants'

import type { OAuthProvider } from '../../Types'
export type { OAuthProvider } from '../../Types'

@Injectable()
export class OAuthService {
  constructor(private readonly prisma: PrismaService, private readonly jwt: JwtService) {}

  private config(provider: OAuthProvider) {
    const { clientId: clientIdKey, clientSecret: clientSecretKey } = OAUTH_PROVIDER_CONFIG_KEYS[provider]
    const clientId = process.env[clientIdKey]
    const clientSecret = process.env[clientSecretKey]
    const prefix = provider.toUpperCase()
    if (!clientId || !clientSecret) throw new ServiceUnavailableException(BACKEND_ERRORS.oauthNotConfigured(provider, prefix))
    const base = (process.env.API_PUBLIC_URL ?? DEFAULT_API_PUBLIC_URL).replace(/\/$/, '')
    return { clientId, clientSecret, callbackUrl: `${base}/auth/${provider}/callback` }
  }

  async begin(providerName: string) {
    const provider = this.asProvider(providerName)
    const config = this.config(provider)
    const state = await this.jwt.signAsync({ purpose: 'oauth', provider }, { expiresIn: AUTH_TOKEN_TTL.oauthState })
    const url = new URL(OAUTH_ENDPOINTS[provider].authorize)
    url.searchParams.set('client_id', config.clientId)
    url.searchParams.set('redirect_uri', config.callbackUrl)
    url.searchParams.set('response_type', 'code')
    url.searchParams.set('state', state)
    if (provider === 'google') {
      url.searchParams.set('scope', 'openid email profile')
      url.searchParams.set('prompt', 'select_account')
    } else if (provider === 'yandex') url.searchParams.set('scope', 'login:email login:info')
    else {
      url.searchParams.set('scope', 'email')
      url.searchParams.set('v', '5.199')
    }
    return url.toString()
  }

  async finish(providerName: string, code: string, state: string) {
    const provider = this.asProvider(providerName)
    const payload = await this.jwt.verifyAsync<{ purpose: string; provider: OAuthProvider }>(state).catch(() => { throw new UnauthorizedException(BACKEND_ERRORS.authExpired) })
    if (payload.purpose !== 'oauth' || payload.provider !== provider) throw new UnauthorizedException(BACKEND_ERRORS.authUnverified)
    const config = this.config(provider)
    const values = new URLSearchParams({ client_id: config.clientId, client_secret: config.clientSecret, redirect_uri: config.callbackUrl, code })
    if (provider !== 'vk') values.set('grant_type', 'authorization_code')
    let providerId = ''
    let email: string | undefined
    let fullName = ''
    if (provider === 'vk') {
      const tokenUrl = new URL(OAUTH_ENDPOINTS.vk.token)
      tokenUrl.search = values.toString()
      const tokenResponse = await fetch(tokenUrl, { signal: AbortSignal.timeout(15000) })
      if (!tokenResponse.ok) {
        console.warn('[oauth] vk token exchange failed', tokenResponse.status, (await tokenResponse.text()).slice(0, 300))
        throw new UnauthorizedException(BACKEND_ERRORS.vkAuthFailed)
      }
      const token = await tokenResponse.json() as { user_id?: number; email?: string; access_token?: string }
      if (!token.user_id || !token.access_token) throw new UnauthorizedException(BACKEND_ERRORS.vkProfileMissing)
      providerId = String(token.user_id)
      email = token.email?.trim().toLowerCase() || undefined
      const infoUrl = new URL(OAUTH_ENDPOINTS.vk.profile)
      infoUrl.search = new URLSearchParams({ user_ids: providerId, fields: 'first_name,last_name', access_token: token.access_token, v: '5.199' }).toString()
      const infoResponse = await fetch(infoUrl, { signal: AbortSignal.timeout(15000) })
      const info = await infoResponse.json() as { response?: { first_name?: string; last_name?: string }[] }
      fullName = `${info.response?.[0]?.first_name ?? ''} ${info.response?.[0]?.last_name ?? ''}`.trim()
    } else {
      const tokenEndpoint = OAUTH_ENDPOINTS[provider].token
      const tokenResponse = await fetch(tokenEndpoint, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: values, signal: AbortSignal.timeout(15000) })
      if (!tokenResponse.ok) {
        console.warn(`[oauth] ${provider} token exchange failed`, tokenResponse.status, (await tokenResponse.text()).slice(0, 300))
        throw new UnauthorizedException(BACKEND_ERRORS.oauthProviderRejected(provider))
      }
      const token = await tokenResponse.json() as { access_token?: string }
      if (!token.access_token) throw new UnauthorizedException(BACKEND_ERRORS.oauthTokenMissingForProvider(provider))
      const infoUrl = OAUTH_ENDPOINTS[provider].profile
      const infoResponse = await fetch(infoUrl, { headers: { Authorization: `Bearer ${token.access_token}` }, signal: AbortSignal.timeout(15000) })
      if (!infoResponse.ok) throw new UnauthorizedException(BACKEND_ERRORS.oauthProfileUnavailable(provider))
      if (provider === 'google') {
        const info = await infoResponse.json() as { sub?: string; email?: string; email_verified?: boolean; name?: string }
        if (!info.sub || !info.email || !info.email_verified) throw new UnauthorizedException(BACKEND_ERRORS.googleEmailUnverified)
        providerId = info.sub
        email = info.email.toLowerCase()
        fullName = info.name ?? ''
      } else {
        const info = await infoResponse.json() as { id?: string; default_email?: string; display_name?: string; real_name?: string; login?: string }
        if (!info.id) throw new UnauthorizedException(BACKEND_ERRORS.yandexProfileMissing)
        providerId = info.id
        email = info.default_email?.trim().toLowerCase() || undefined
        fullName = info.real_name ?? info.display_name ?? info.login ?? ''
      }
    }

    if (!providerId) throw new UnauthorizedException(BACKEND_ERRORS.oauthIdMissing)
    const existingAccount = await this.prisma.oAuthAccount.findUnique({ where: { provider_providerId: { provider, providerId } }, include: { user: true } })
    let user = existingAccount?.user
    if (!user && email) user = await this.prisma.user.findUnique({ where: { email } }) ?? undefined
    if (!user) {
      const username = email ? undefined : `${provider}_${providerId}`.slice(0, 30).toLowerCase()
      user = await this.prisma.user.create({ data: { fullName: fullName || `${provider.toUpperCase()} ${BACKEND_TEXT.oauthFallbackUserLabel}`, email, username, password: await bcrypt.hash(randomUUID(), PASSWORD_HASH_ROUNDS) } })
    }
    if (!existingAccount) await this.prisma.oAuthAccount.create({ data: { provider, providerId, userId: user.id } })
    const accessToken = await this.jwt.signAsync({ sub: user.id, email: user.email }, { expiresIn: AUTH_TOKEN_TTL.access })
    const refreshToken = await this.jwt.signAsync({ sub: user.id, type: 'refresh' }, { expiresIn: AUTH_TOKEN_TTL.refresh })
    return { accessToken, refreshToken }
  }

  private asProvider(value: string): OAuthProvider {
    if (value === 'google' || value === 'yandex' || value === 'vk') return value
    throw new ServiceUnavailableException(BACKEND_ERRORS.unsupportedAuthProvider)
  }
}
