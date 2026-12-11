import { Body, Controller, Post, UseGuards } from '@nestjs/common'
import { API_ROUTES } from '../../Routs'
import { AuthGuard } from '../../guards/auth.guard'
import { AppService } from '../../services/core/app.service'

@Controller()
@UseGuards(AuthGuard)
export class SubscriptionController {
  constructor(private readonly service: AppService) {}

  @Post(API_ROUTES.subscriptionCheckout) checkout(@Body() body: { plan: string }) { return this.service.checkout(body.plan) }
}
