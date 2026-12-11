import { Body, Controller, Get, Param, Post, Query, Req, Res, UseGuards } from '@nestjs/common'
import { API_ROUTES } from '../../Routs'
import { BACKEND_ERRORS } from '../../errors'
import { DEFAULT_CLIENT_APP_URL } from '../../constants'
import { AuthGuard } from '../../guards/auth.guard'
import { OAuthService } from '../../services/auth/oauth.service'
import { AppService } from '../../services/core/app.service'
import type { ForgotPasswordRequest, LoginRequest, RegisterRequest, ResetPasswordRequest } from '../../Types'

@Controller()
export class AuthController {
  constructor(private readonly service: AppService, private readonly oauth: OAuthService) {}

  @Post(API_ROUTES.auth.login) login(@Body() body: LoginRequest) { return this.service.login(body.identifier, body.password) }
  @Post(API_ROUTES.auth.register) register(@Body() body: RegisterRequest) { return this.service.register(body.fullName, body.email, body.password, body.username, body.phone) }
  @Post(API_ROUTES.auth.forgotPassword) forgotPassword(@Body() body: ForgotPasswordRequest) { return this.service.requestPasswordReset(body.email) }
  @Post(API_ROUTES.auth.resetPassword) resetPassword(@Body() body: ResetPasswordRequest) { return this.service.resetPassword(body.token, body.password) }

  @Get(API_ROUTES.auth.provider) async oauthStart(@Param('provider') provider: string, @Res() response: any) {
    try { response.redirect(await this.oauth.begin(provider)) }
    catch (error) {
      const message = error instanceof Error ? error.message : BACKEND_ERRORS.oauthStartFailed
      const appUrl = process.env.CLIENT_APP_URL ?? DEFAULT_CLIENT_APP_URL
      response.redirect(`${appUrl}/?authError=${encodeURIComponent(message)}`)
    }
  }

  @Get(API_ROUTES.auth.providerCallback) async oauthCallback(@Param('provider') provider: string, @Query('code') code: string, @Query('state') state: string, @Res() response: any) {
    try {
      if (!code || !state) throw new Error(BACKEND_ERRORS.oauthCancelled)
      const tokens = await this.oauth.finish(provider, code, state)
      const appUrl = process.env.CLIENT_APP_URL ?? DEFAULT_CLIENT_APP_URL
      response.redirect(`${appUrl}/#accessToken=${encodeURIComponent(tokens.accessToken)}&refreshToken=${encodeURIComponent(tokens.refreshToken)}`)
    } catch (error) {
      const message = error instanceof Error ? error.message : BACKEND_ERRORS.oauthFinishFailed
      const appUrl = process.env.CLIENT_APP_URL ?? DEFAULT_CLIENT_APP_URL
      response.redirect(`${appUrl}/?authError=${encodeURIComponent(message)}`)
    }
  }

  @UseGuards(AuthGuard) @Post(API_ROUTES.auth.logout) logout() { return { success: true } }
}
