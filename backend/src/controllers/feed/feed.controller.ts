import { Body, Controller, Get, Param, Post, Query, Req, UploadedFile, UseGuards, UseInterceptors } from '@nestjs/common'
import { FileInterceptor } from '@nestjs/platform-express'
import { API_ROUTES } from '../../Routs'
import type { FeedReactionRequest, FeedRequest, FeedUpload } from '../../Types'
import { AuthGuard } from '../../guards/auth.guard'
import { OptionalAuthGuard } from '../../guards/optional-auth.guard'
import { AppService } from '../../services/core/app.service'

@Controller()
export class FeedController {
  constructor(private readonly service: AppService) {}

  @UseGuards(OptionalAuthGuard) @Get(API_ROUTES.feedPosts)
  feed(@Query('guestId') guestId = 'guest-browser', @Req() req: FeedRequest) { return this.service.listFeed(guestId, req.userId) }

  @UseGuards(AuthGuard) @Post(API_ROUTES.feedPosts) @UseInterceptors(FileInterceptor('media', { limits: { fileSize: 100 * 1024 * 1024 } }))
  createFeedPost(@Body() body: { content?: string }, @UploadedFile() file: FeedUpload | undefined, @Req() req: { userId: string }) {
    return this.service.createFeedPost(req.userId, body.content ?? '', file)
  }

  @UseGuards(OptionalAuthGuard) @Post(API_ROUTES.feedPostReactions)
  reactToFeedPost(@Param('postId') postId: string, @Body() body: FeedReactionRequest, @Req() req: FeedRequest) {
    return this.service.reactToFeedPost(postId, body.reaction, body.guestId ?? '', req.userId)
  }
}
