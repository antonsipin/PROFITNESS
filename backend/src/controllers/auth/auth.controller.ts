import { Body, Controller, Get, Param, Post, Query, Req, Res, UseGuards } from '@nestjs/common'
import { API_ROUTES } from '../../Routs'
import { BACKEND_ERRORS } from '../../errors'
import { DEFAULT_API_PUBLIC_URL, DEFAULT_CLIENT_APP_URL } from '../../constants'
import { AuthGuard } from '../../guards/auth.guard'
import { OAuthService } from '../../services/auth/oauth.service'
import { AppService } from '../../services/core/app.service'
import type { ForgotPasswordRequest, LoginRequest, RegisterRequest, ResetPasswordRequest } from '../../Types'

const VK_PKCE_COOKIE = 'vkid_oauth_pkce'

function vkCookieOptions() {
  const apiBase = (process.env.API_PUBLIC_URL ?? DEFAULT_API_PUBLIC_URL).replace(/\/$/, '')
  const callbackUrl = `${apiBase}/auth/vk/callback`
  return { path: new URL(callbackUrl).pathname, secure: callbackUrl.startsWith('https://'), sameSite: 'lax' as const }
}

function readCookie(header: string | undefined, name: string) {
  const value = header?.split(';').map((cookie) => cookie.trim()).find((cookie) => cookie.startsWith(`${name}=`))?.slice(name.length + 1)
  return value ? decodeURIComponent(value) : undefined
}

@Controller()
export class AuthController {
  constructor(private readonly service: AppService, private readonly oauth: OAuthService) {}

  @Post(API_ROUTES.auth.login) login(@Body() body: LoginRequest) { return this.service.login(body.identifier, body.password) }
  @Post(API_ROUTES.auth.register) register(@Body() body: RegisterRequest) { return this.service.register(body.fullName, body.email, body.password, body.username, body.phone) }
  @Post(API_ROUTES.auth.forgotPassword) forgotPassword(@Body() body: ForgotPasswordRequest) { return this.service.requestPasswordReset(body.email) }
  @Post(API_ROUTES.auth.resetPassword) resetPassword(@Body() body: ResetPasswordRequest) { return this.service.resetPassword(body.token, body.password) }

  @Get(API_ROUTES.auth.provider) async oauthStart(@Param('provider') provider: string, @Res() response: any) {
    try {
      const result = await this.oauth.begin(provider)
      if (typeof result === 'string') return response.redirect(result)
      response.cookie(VK_PKCE_COOKIE, result.pkceCookie, { ...vkCookieOptions(), httpOnly: true, maxAge: 10 * 60 * 1000 })
      return response.redirect(result.url)
    }
    catch (error) {
      const message = error instanceof Error ? error.message : BACKEND_ERRORS.oauthStartFailed
      const appUrl = process.env.CLIENT_APP_URL ?? DEFAULT_CLIENT_APP_URL
      return response.redirect(`${appUrl}/?authError=${encodeURIComponent(message)}`)
    }
  }

  @Get(API_ROUTES.auth.providerCallback) async oauthCallback(@Param('provider') provider: string, @Query('code') code: string, @Query('state') state: string, @Query('device_id') deviceId: string, @Req() request: any, @Res() response: any) {
    let redirectUrl: string
    try {
      if (!code || !state) throw new Error(BACKEND_ERRORS.oauthCancelled)
      const pkceCookie = provider === 'vk' ? readCookie(request.headers?.cookie, VK_PKCE_COOKIE) : undefined
      const tokens = await this.oauth.finish(provider, code, state, deviceId, pkceCookie)
      const appUrl = process.env.CLIENT_APP_URL ?? DEFAULT_CLIENT_APP_URL
      redirectUrl = `${appUrl}/#accessToken=${encodeURIComponent(tokens.accessToken)}&refreshToken=${encodeURIComponent(tokens.refreshToken)}`
    } catch (error) {
      const message = error instanceof Error ? error.message : BACKEND_ERRORS.oauthFinishFailed
      const appUrl = process.env.CLIENT_APP_URL ?? DEFAULT_CLIENT_APP_URL
      redirectUrl = `${appUrl}/?authError=${encodeURIComponent(message)}`
    }
    if (provider === 'vk') response.clearCookie(VK_PKCE_COOKIE, vkCookieOptions())
    return response.redirect(redirectUrl)
  }

  @UseGuards(AuthGuard) @Post(API_ROUTES.auth.logout) logout() { return { success: true } }
}
