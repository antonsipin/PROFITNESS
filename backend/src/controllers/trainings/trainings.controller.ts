import { Body, Controller, Get, Param, Patch, Post, Req, UseGuards } from '@nestjs/common'
import { API_ROUTES } from '../../Routs'
import type { TrainingCompleteRequest, TrainingRequest } from '../../Types'
import { AuthGuard } from '../../guards/auth.guard'
import { AppService } from '../../services/core/app.service'

@Controller()
@UseGuards(AuthGuard)
export class TrainingsController {
  constructor(private readonly service: AppService) {}

  @Post(API_ROUTES.customTrainings) saveTraining(@Body() body: TrainingRequest, @Req() req: { userId: string }) { return this.service.saveCustom(body.title, body.content, req.userId) }
  @Get(API_ROUTES.customTrainings) customTrainings(@Req() req: { userId: string }) { return this.service.customTrainings(req.userId) }
  @Patch(API_ROUTES.customTraining) updateCustomTraining(@Param('id') id: string, @Body() body: TrainingRequest, @Req() req: { userId: string }) { return this.service.updateCustomTraining(id, body.title, body.content, req.userId) }
  @Post(API_ROUTES.completeCustomTraining) completeCustomTraining(@Param('id') id: string, @Body() body: { duration?: number }, @Req() req: { userId: string }) { return this.service.completeCustomTraining(id, body.duration, req.userId) }
  @Post(API_ROUTES.completeTraining) completeTraining(@Body() body: TrainingCompleteRequest, @Req() req: { userId: string }) { return this.service.complete(body.exerciseId, body.duration, req.userId, body.title) }
}
