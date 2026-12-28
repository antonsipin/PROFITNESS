import { Body, Controller, Get, Post, Req, UseGuards } from '@nestjs/common'
import { API_ROUTES } from '../../Routs'
import { AuthGuard } from '../../guards/auth.guard'
import { AppService } from '../../services/core/app.service'

@Controller(API_ROUTES.chatMessages)
@UseGuards(AuthGuard)
export class ChatController {
  constructor(private readonly service: AppService) {}

  @Get() messages(@Req() req: { userId: string }) { return this.service.messages(req.userId) }
  @Post() sendMessage(@Body() body: { content: string; mode?: 'coach' | 'planner' }, @Req() req: { userId: string }) { return this.service.sendMessage(body.content, req.userId, body.mode) }
}
