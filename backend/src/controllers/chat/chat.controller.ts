import { Body, Controller, Get, Post, Req, UseGuards } from '@nestjs/common'
import { API_ROUTES } from '../../Routs'
import { AuthGuard } from '../../guards/auth.guard'
import { AppService } from '../../services/core/app.service'
import type { ChatAgentMode } from '../../services/chat/chat-rag'

@Controller(API_ROUTES.chat)
@UseGuards(AuthGuard)
export class ChatController {
  constructor(private readonly service: AppService) {}

  @Get(API_ROUTES.chatMessages) messages(@Req() req: { userId: string }) { return this.service.messages(req.userId) }
  @Get(API_ROUTES.chatSuggestions) suggestions(@Req() req: { userId: string }) { return this.service.chatSuggestions(req.userId) }
  @Post(API_ROUTES.chatMessages) sendMessage(@Body() body: { content: string; mode?: ChatAgentMode | 'coach' }, @Req() req: { userId: string }) { return this.service.sendMessage(body.content, req.userId, body.mode) }
}
