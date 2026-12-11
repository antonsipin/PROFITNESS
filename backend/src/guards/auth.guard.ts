import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common'
import { JwtService } from '@nestjs/jwt'
import { BACKEND_ERRORS } from '../errors'

@Injectable()
export class AuthGuard implements CanActivate {
  constructor(private readonly jwt: JwtService) {}

  async canActivate(context: ExecutionContext) {
    const request = context.switchToHttp().getRequest<{ headers: Record<string, string | undefined>; userId?: string }>()
    const token = request.headers.authorization?.match(/^Bearer\s+(.+)$/i)?.[1]
    if (!token) throw new UnauthorizedException(BACKEND_ERRORS.missingAuthToken)
    try {
      const payload = await this.jwt.verifyAsync<{ sub: string; type?: string }>(token)
      if (!payload.sub || payload.type === 'refresh') throw new UnauthorizedException(BACKEND_ERRORS.invalidAuthToken)
      request.userId = payload.sub
      return true
    } catch { throw new UnauthorizedException(BACKEND_ERRORS.expiredAuthToken) }
  }
}
