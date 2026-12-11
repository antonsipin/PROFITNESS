import { Controller, Get } from '@nestjs/common'
import { API_ROUTES } from '../../Routs'
import { AppService } from '../../services/core/app.service'

@Controller()
export class HealthController {
  constructor(private readonly service: AppService) {}

  @Get(API_ROUTES.health) health() { return this.service.health() }
}
