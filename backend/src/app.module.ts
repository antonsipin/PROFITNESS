import { Module } from '@nestjs/common'
import { JwtModule } from '@nestjs/jwt'
import { HealthController } from './controllers/health/health.controller'
import { AuthController } from './controllers/auth/auth.controller'
import { ProfileController } from './controllers/profile/profile.controller'
import { ExercisesController } from './controllers/exercises/exercises.controller'
import { TrainingsController } from './controllers/trainings/trainings.controller'
import { ProgressController } from './controllers/progress/progress.controller'
import { ChatController } from './controllers/chat/chat.controller'
import { FeedController } from './controllers/feed/feed.controller'
import { SubscriptionController } from './controllers/subscription/subscription.controller'
import { AppService } from './services/core/app.service'
import { PrismaService } from './services/infrastructure/prisma.service'
import { RedisService } from './services/infrastructure/redis.service'
import { EventsService } from './services/infrastructure/events.service'
import { AuthGuard } from './guards/auth.guard'
import { WgerService } from './services/exercises/wger.service'
import { OptionalAuthGuard } from './guards/optional-auth.guard'
import { FeedGateway } from './gateways/feed.gateway'
import { OAuthService } from './services/auth/oauth.service'
import { ObjectStorageService } from './services/infrastructure/object-storage.service'
import { MediaController } from './controllers/media/media.controller'
import { ProfFitnessMcpService } from './services/chat/profitness-mcp.service'

@Module({
  imports: [JwtModule.register({ secret: process.env.JWT_SECRET! })],
  controllers: [HealthController, AuthController, ProfileController, ExercisesController, TrainingsController, ProgressController, ChatController, FeedController, SubscriptionController, MediaController],
  providers: [AppService, ProfFitnessMcpService, PrismaService, RedisService, EventsService, AuthGuard, OptionalAuthGuard, FeedGateway, OAuthService, WgerService, ObjectStorageService],
})
export class AppModule {}
