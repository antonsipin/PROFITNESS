import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common'
import { JwtService } from '@nestjs/jwt'

@Injectable()
export class OptionalAuthGuard implements CanActivate {
  constructor(private readonly jwt: JwtService) {}

  async canActivate(context: ExecutionContext) {
    const request = context.switchToHttp().getRequest<{ headers: Record<string, string | undefined>; userId?: string }>()
    const token = request.headers.authorization?.match(/^Bearer\s+(.+)$/i)?.[1]
    if (token) {
      try {
        const payload = await this.jwt.verifyAsync<{ sub: string; type?: string }>(token)
        if (payload.sub && payload.type !== 'refresh') request.userId = payload.sub
      } catch { /* Guests and expired tokens can still read and react as guests. */ }
    }
    return true
  }
}
