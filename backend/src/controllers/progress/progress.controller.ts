import { Controller, Get, Req, UseGuards } from '@nestjs/common'
import { API_ROUTES } from '../../Routs'
import { AuthGuard } from '../../guards/auth.guard'
import { AppService } from '../../services/core/app.service'

@Controller()
@UseGuards(AuthGuard)
export class ProgressController {
  constructor(private readonly service: AppService) {}

  @Get(API_ROUTES.progress) progress(@Req() req: { userId: string }) { return this.service.progress(req.userId) }
}
