import { Controller, Get, Query } from '@nestjs/common'
import { API_ROUTES } from '../../Routs'
import { WgerService } from '../../services/exercises/wger.service'
import { AppService } from '../../services/core/app.service'

@Controller()
export class ExercisesController {
  constructor(private readonly service: AppService, private readonly wger: WgerService) {}

  @Get(API_ROUTES.exercises) exercises(@Query('muscleGroup') group?: string) { return this.service.listExercises(group) }
  @Get(API_ROUTES.exerciseVideos) exerciseVideos(@Query('exerciseName') exerciseName = '', @Query('offset') offset?: string, @Query('search') search = '') {
    return this.wger.getVideos(exerciseName, Number(offset ?? 0), search)
  }
}
