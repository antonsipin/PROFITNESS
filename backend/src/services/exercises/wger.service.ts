import { Injectable, Logger, ServiceUnavailableException } from '@nestjs/common'
import { BACKEND_TEXT } from '../../text.constants'
import { RedisService } from '../infrastructure/redis.service'
import { EXERCISE_NAME_ALIASES, WGER_API_BASE_URL, WGER_CATALOG_CACHE_KEY, WGER_CACHE_TTL_SECONDS, WGER_VIDEO_CACHE_PREFIX, WGER_VIDEO_LICENSES, WGER_SITE_URL, WGER_CATEGORY_BY_GROUP, WGER_EXERCISE_LANGUAGE_IDS, WGER_EXERCISE_CACHE_KEY, WGER_EXERCISE_ENDPOINT, WGER_EXERCISE_QUERY, WGER_SHRUGS_EXERCISE_IDS, HTTP_ACCEPT_JSON } from '../../constants'

import type { ExerciseVideo, WgerExerciseInfo, WgerLicense } from '../../Types'
import { BACKEND_ERRORS } from '../../errors'
export type { ExerciseVideo } from '../../Types'
export type WgerExercise = { id: string; name: string; muscleGroup: string; duration: number; calories: number; image?: string; videoUrl?: string; videoAvailable?: boolean }

function normalize(value: string) {
  return value.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim()
}

@Injectable()
export class WgerService {
  private readonly logger = new Logger(WgerService.name)
  private readonly baseUrl = WGER_API_BASE_URL
  private readonly imageAvailability = new Map<string, boolean>()

  constructor(private readonly redis: RedisService) {}

  async getVideos(exerciseName: string, _offset = 0, _search = '', requestedExerciseId = '') {
    const wgerExerciseId = /^wger-(\d+)$/.exec(requestedExerciseId)?.[1]
    const acceptedAliases = (EXERCISE_NAME_ALIASES[exerciseName] ?? [exerciseName])
      .map(normalize)
      .filter((alias) => alias.length > 0)
    if (!wgerExerciseId && !acceptedAliases.length) {
      return { matched: false, videos: [], totalVideos: 0, offset: 0, nextOffset: null }
    }

    let catalog: { translations: string[]; videos: ExerciseVideo[] }[]
    try {
      catalog = await this.getCatalog()
    } catch (error) {
      throw error
    }
    const matchedExercises = catalog.filter((exercise) => {
      if (wgerExerciseId) {
        return exercise.videos.some((video) => new URL(video.exerciseUrl).pathname.startsWith(`/exercise/${wgerExerciseId}/`))
      }
      const names = exercise.translations.map(normalize).filter((name) => name.length > 0)
      return acceptedAliases.some((alias) => names.includes(alias)) && exercise.videos.length > 0
    })

    const candidates = this.uniqueVideos(matchedExercises.flatMap((exercise) => exercise.videos))
      .sort((a, b) => Number(b.isMain) - Number(a.isMain))
    const checked = await Promise.all(candidates.map(async (video) => ({ video, available: await this.isVideoAvailable(video) })))
    const matchedVideos = checked.filter((item) => item.available).map((item) => item.video)
    if (matchedVideos.length) {
      return { matched: true, videos: matchedVideos, totalVideos: matchedVideos.length, offset: 0, nextOffset: null }
    }

    return {
      matched: false,
      videos: [],
      totalVideos: 0,
      offset: 0,
      nextOffset: null,
    }
  }

  async listExercises(group: string): Promise<WgerExercise[]> {
    const categories = WGER_CATEGORY_BY_GROUP[group]
    if (!categories) return []
    const categoryIds = Array.isArray(categories) ? categories : [categories]
    const categoryResults = await Promise.all(categoryIds.map((category) => this.listExercisesByCategory(group, category)))
    const candidates = [...new Map(categoryResults.flat().map((exercise) => [exercise.id, exercise])).values()]

    let catalog: { translations: string[]; videos: ExerciseVideo[] }[] = []
    try { catalog = await this.getCatalog() } catch { /* Still keep exercises whose image URL is verifiably available. */ }
    const mediaChecked = await Promise.all(candidates.map(async (exercise) => {
      const imageUrl = exercise.image
      const wgerId = exercise.id.replace(/^wger-/, '')
      const videos = catalog.flatMap((entry) => entry.videos).filter((video) => {
        try { return new URL(video.exerciseUrl).pathname.startsWith(`/exercise/${wgerId}/`) } catch { return false }
      })
      const [imageAvailable, availableVideos] = await Promise.all([
        imageUrl ? this.isImageAvailable(imageUrl) : Promise.resolve(false),
        Promise.all(videos.map(async (video) => ({ video, available: await this.isVideoAvailable(video) }))).then((results) => results.filter((result) => result.available).map((result) => result.video)),
      ])
      if (!imageAvailable && !availableVideos.length) return null
      return { ...exercise, image: imageAvailable ? imageUrl : undefined, videoUrl: availableVideos[0]?.url, videoAvailable: availableVideos.length > 0 }
    }))
    const availableExercises = mediaChecked.filter((exercise) => exercise !== null) as WgerExercise[]
    const hasBarbellShrugs = availableExercises.some((exercise) => exercise.id === WGER_SHRUGS_EXERCISE_IDS.barbell)
    if (!hasBarbellShrugs) return availableExercises
    const genericShrugs = availableExercises.find((exercise) => exercise.id === WGER_SHRUGS_EXERCISE_IDS.generic)
    return availableExercises.flatMap((exercise) => {
      if (exercise.id === WGER_SHRUGS_EXERCISE_IDS.generic) return []
      if (exercise.id === WGER_SHRUGS_EXERCISE_IDS.barbell && genericShrugs?.videoUrl) {
        return [{ ...exercise, videoUrl: genericShrugs.videoUrl, videoAvailable: true }]
      }
      return [exercise]
    })
  }

  private async listExercisesByCategory(group: string, category: number): Promise<WgerExercise[]> {
    const cacheKey = WGER_EXERCISE_CACHE_KEY(category)
    const cached = await this.redis.get<Array<{ id: string; name: string; muscleGroup: string; duration: number; calories: number; image?: string }>>(cacheKey)
    if (cached?.length) return cached.map((exercise) => ({ ...exercise, muscleGroup: group }))

    const query = new URLSearchParams({ ...WGER_EXERCISE_QUERY, category: String(category) })
    let url: string | null = `${this.baseUrl}${WGER_EXERCISE_ENDPOINT}?${query}`
    const records: Array<Record<string, unknown>> = []
    while (url) {
      const response = await fetch(url, { headers: { Accept: HTTP_ACCEPT_JSON }, signal: AbortSignal.timeout(20000) })
      if (!response.ok) throw new ServiceUnavailableException(BACKEND_ERRORS.wgerApiHttpError(response.status))
      const payload = await response.json() as { results?: Array<Record<string, unknown>>; next?: string | null }
      records.push(...(payload.results ?? []))
      url = payload.next ?? null
    }
    const exercises = records.flatMap((item) => {
      const translations = Array.isArray(item.translations) ? item.translations as Array<Record<string, unknown>> : []
      const preferred = translations.find((value) => value.language === WGER_EXERCISE_LANGUAGE_IDS.preferred)
      const fallback = translations.find((value) => value.language === WGER_EXERCISE_LANGUAGE_IDS.fallback)
      const translation = [preferred, fallback, ...translations].find((value) => typeof value?.name === 'string' && value.name.trim())
      const name = typeof translation?.name === 'string' ? translation.name.trim() : ''
      if (!name || typeof item.id !== 'number') return []
      const images = Array.isArray(item.images) ? item.images as Array<Record<string, unknown>> : []
      const image = images.find((value) => value.is_main === true)?.image ?? images[0]?.image
      return [{ id: `wger-${item.id}`, name, muscleGroup: group, duration: 5, calories: 30, image: typeof image === 'string' ? image : undefined }]
    })
    await this.redis.set(cacheKey, exercises, WGER_CACHE_TTL_SECONDS.catalog)
    return exercises
  }

  private async isImageAvailable(url: string) {
    const cached = this.imageAvailability.get(url)
    if (cached !== undefined) return cached
    try {
      let response = await fetch(url, { method: 'HEAD', signal: AbortSignal.timeout(8000) })
      if (response.status === 405 || response.status === 501) {
        response = await fetch(url, { headers: { Range: 'bytes=0-0' }, signal: AbortSignal.timeout(8000) })
      }
      const contentType = response.headers.get('content-type')?.toLowerCase() ?? ''
      const available = response.ok && contentType.startsWith('image/')
      await response.body?.cancel()
      this.imageAvailability.set(url, available)
      return available
    } catch {
      this.imageAvailability.set(url, false)
      return false
    }
  }

  private uniqueVideos(videos: ExerciseVideo[]) {
    return [...new Map(videos.map((video) => [video.url, video])).values()]
  }

  private async isVideoAvailable(video: ExerciseVideo) {
    const cacheKey = `${WGER_VIDEO_CACHE_PREFIX}${video.id}`
    const cached = await this.redis.get<boolean>(cacheKey)
    if (cached !== null) return cached
    try {
      const response = await fetch(video.url, {
        headers: { Range: 'bytes=0-1' },
        signal: AbortSignal.timeout(8000),
      })
      const contentType = response.headers.get('content-type') ?? ''
      const available = response.status === 206 || (response.ok && /video\/|octet-stream/i.test(contentType))
      await response.body?.cancel()
      await this.redis.set(cacheKey, available, WGER_CACHE_TTL_SECONDS.availableVideo)
      return available
    } catch {
      await this.redis.set(cacheKey, false, WGER_CACHE_TTL_SECONDS.unavailableVideo)
      return false
    }
  }

  private async getCatalog(): Promise<{ translations: string[]; videos: ExerciseVideo[] }[]> {
    const cached = await this.redis.get<{ translations: string[]; videos: ExerciseVideo[] }[]>(WGER_CATALOG_CACHE_KEY)
    if (cached?.length) return cached

    let url: string | null = `${this.baseUrl}/exerciseinfo/?language=2&limit=100`
    const exercises: WgerExerciseInfo[] = []
    while (url) {
      try {
        const response = await fetch(url, { headers: { Accept: 'application/json' }, signal: AbortSignal.timeout(20_000) })
        if (!response.ok) throw new Error(BACKEND_ERRORS.wgerApiHttpError(response.status))
        const page = await response.json() as { results?: WgerExerciseInfo[]; next?: string | null }
        exercises.push(...(page.results ?? []))
        url = page.next ?? null
      } catch (error) {
        const reason = error instanceof Error ? error.message : 'unknown network error'
        this.logger.warn(`Could not load wger video catalog: ${reason}`)
        throw new ServiceUnavailableException(BACKEND_ERRORS.videoCatalogUnavailable)
      }
    }

    const licenseIds = [...new Set(exercises.flatMap((exercise) => (exercise.videos ?? []).map((video) => video.license).filter((id): id is number => typeof id === 'number')))]
    await Promise.all(licenseIds.map((id) => this.loadLicense(id)))
    const catalog = exercises.map((exercise) => {
      const translations = exercise.translations?.map((translation) => translation.name).filter(Boolean) ?? []
      const title = translations[0] ?? `wger exercise ${exercise.id}`
      return {
        translations,
        videos: (exercise.videos ?? []).map((video) => {
          const license = WGER_VIDEO_LICENSES[video.license ?? -1] ?? { name: BACKEND_TEXT.text077, url: `${this.baseUrl}/license/${video.license ?? ''}/` }
          return {
            id: String(video.id),
            exerciseName: title,
            url: video.video,
            provider: 'file' as const,
            isMain: Boolean(video.is_main),
            duration: video.duration == null ? null : Number(video.duration),
            width: video.width ?? null,
            height: video.height ?? null,
            author: video.license_author || BACKEND_TEXT.text078,
            licenseName: video.license_title || license.name,
            licenseUrl: license.url,
            exerciseUrl: `${WGER_SITE_URL}/exercise/${exercise.id}/view-base`,
          } satisfies ExerciseVideo
        }),
      }
    })

    await this.redis.set(WGER_CATALOG_CACHE_KEY, catalog, WGER_CACHE_TTL_SECONDS.catalog)
    this.logger.log(`Loaded ${catalog.length} exercises from wger`)
    return catalog
  }

  private async loadLicense(id: number) {
    if (WGER_VIDEO_LICENSES[id]) return
    try {
      const response = await fetch(`${this.baseUrl}/license/${id}/`, { signal: AbortSignal.timeout(10_000) })
      if (!response.ok) return
      const license = await response.json() as WgerLicense
      WGER_VIDEO_LICENSES[id] = { name: license.short_name || license.full_name || BACKEND_TEXT.text077, url: license.url || `${this.baseUrl}/license/${id}/` }
    } catch { /* use the wger license page as a safe fallback */ }
  }
}
