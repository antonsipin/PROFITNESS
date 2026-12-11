import { Body, Controller, Get, Patch, Post, Req, UploadedFile, UseGuards, UseInterceptors } from '@nestjs/common'
import { FileInterceptor } from '@nestjs/platform-express'
import { API_ROUTES } from '../../Routs'
import type { FeedUpload } from '../../Types'
import { AuthGuard } from '../../guards/auth.guard'
import { AppService } from '../../services/core/app.service'

@Controller()
@UseGuards(AuthGuard)
export class ProfileController {
  constructor(private readonly service: AppService) {}

  @Get(API_ROUTES.profile) profile(@Req() req: { userId: string }) { return this.service.profile(req.userId) }
  @Get(API_ROUTES.trainingDay) trainingDay(@Req() req: { userId: string }) { return this.service.trainingDay(req.userId) }
  @Patch(API_ROUTES.profile) updateProfile(@Body() body: Record<string, unknown>, @Req() req: { userId: string }) { return this.service.updateProfile(body, req.userId) }
  @Post(API_ROUTES.profileAvatar) @UseInterceptors(FileInterceptor('avatar', { limits: { fileSize: 8 * 1024 * 1024 } }))
  uploadAvatar(@UploadedFile() file: FeedUpload | undefined, @Req() req: { userId: string }) { return this.service.updateAvatar(req.userId, file) }
  @Patch(API_ROUTES.profileLevel) setLevel(@Body() body: { level: string }, @Req() req: { userId: string }) { return this.service.updateProfile({ level: body.level }, req.userId) }
}
