import { BadRequestException, Body, Controller, Get, Header, Param, Post, Query, ServiceUnavailableException, StreamableFile } from '@nestjs/common'
import { API_ROUTES } from '../../Routs'
import { EXERCISE_DB_MEDIA_PROXY_URL } from '../../constants'
import { WgerService } from '../../services/exercises/wger.service'
import { AppService } from '../../services/core/app.service'

const exerciseGifCache = new Map<string, { buffer: Buffer; expiresAt: number }>()
const exerciseGifRequests = new Map<string, Promise<Buffer>>()

@Controller()
export class ExercisesController {
  constructor(private readonly service: AppService, private readonly wger: WgerService) {}

  @Get(API_ROUTES.exercises) exercises(@Query('muscleGroup') group?: string) { return this.service.listExercises(group) }
  @Post(API_ROUTES.exerciseAnimationFallback)
  findExerciseAnimationFallback(@Body() body: { exerciseName?: string; failedUrl?: string }) {
    if (typeof body.exerciseName !== 'string' || body.exerciseName.trim().length < 2 || body.exerciseName.length > 160) throw new BadRequestException()
    return this.service.findExerciseAnimationFallback(body.exerciseName.trim(), typeof body.failedUrl === 'string' ? body.failedUrl : '')
  }
  @Get(API_ROUTES.exerciseVideos) exerciseVideos(@Query('exerciseName') exerciseName = '', @Query('offset') offset?: string, @Query('search') search = '', @Query('exerciseId') exerciseId = '') {
    return this.wger.getVideos(exerciseName, Number(offset ?? 0), search, exerciseId)
  }

  @Get(API_ROUTES.exerciseMedia)
  @Header('Cache-Control', 'public, max-age=86400, stale-while-revalidate=604800')
  async exerciseMedia(@Param('fileName') fileName: string): Promise<StreamableFile> {
    if (!/^[a-zA-Z0-9_-]+\.gif$/i.test(fileName)) throw new BadRequestException()
    const cached = exerciseGifCache.get(fileName)
    if (cached && cached.expiresAt > Date.now()) return new StreamableFile(cached.buffer, { type: 'image/gif', length: cached.buffer.byteLength })
    const pending = exerciseGifRequests.get(fileName)
    if (pending) {
      const buffer = await pending
      return new StreamableFile(buffer, { type: 'image/gif', length: buffer.byteLength })
    }

    const request = (async () => {
      try {
        const mediaUrl = new URL(EXERCISE_DB_MEDIA_PROXY_URL)
        mediaUrl.searchParams.set('url', `static.exercisedb.dev/media/${fileName}`)
        const upstream = await fetch(mediaUrl, { signal: AbortSignal.timeout(15000) })
        if (!upstream.ok || !upstream.headers.get('content-type')?.startsWith('image/')) throw new Error(`ExerciseDB media HTTP ${upstream.status}`)
        const buffer = Buffer.from(await upstream.arrayBuffer())
        if (exerciseGifCache.size >= 200) exerciseGifCache.delete(exerciseGifCache.keys().next().value!)
        exerciseGifCache.set(fileName, { buffer, expiresAt: Date.now() + 86_400_000 })
        return buffer
      } catch (error) {
        console.warn('[exercises] GIF proxy request failed', fileName, error instanceof Error ? error.message : 'unknown error')
        throw new ServiceUnavailableException()
      } finally {
        exerciseGifRequests.delete(fileName)
      }
    })()
    exerciseGifRequests.set(fileName, request)
    const buffer = await request
    return new StreamableFile(buffer, { type: 'image/gif', length: buffer.byteLength })
  }
}
