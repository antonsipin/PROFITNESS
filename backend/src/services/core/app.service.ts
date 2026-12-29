import { BadRequestException, ConflictException, Injectable, NotFoundException, ServiceUnavailableException, UnauthorizedException } from '@nestjs/common'
import { BACKEND_TEXT } from '../../text.constants'
import { JwtService } from '@nestjs/jwt'
import * as bcrypt from 'bcryptjs'
import { Prisma } from '@prisma/client'
import { mkdir, unlink, writeFile } from 'node:fs/promises'
import { createHash, randomBytes, randomUUID } from 'node:crypto'
import { join } from 'node:path'
import { EventsService } from '../infrastructure/events.service'
import { PrismaService } from '../infrastructure/prisma.service'
import { RedisService } from '../infrastructure/redis.service'
import { WgerService, type WgerExercise } from '../exercises/wger.service'
import { FeedGateway } from '../../gateways/feed.gateway'
import { ObjectStorageService } from '../infrastructure/object-storage.service'
import { BACKEND_ERRORS } from '../../errors'
import { getProgressSuggestions, rankExercises, retrieveAppKnowledge, type ChatAgentMode } from '../chat/chat-rag'
import { runChatRagGraph, type ChatHistory } from '../chat/chat-rag-graph'
import nodemailer from 'nodemailer'
import { AUTH_TOKEN_TTL, AVATAR_MEDIA_TYPES, CLOUDRU_API_KEY, CLOUDRU_API_URL, CLOUDRU_GIGACHAT_MODEL, DEFAULT_CLIENT_APP_URL, DEMO_USER_ID, EXERCISE_DB_API_URL, EXERCISE_DB_BODY_PART_BY_GROUP, EXERCISE_DB_CACHE_PREFIX, EXERCISE_DB_CACHE_SUFFIX, EXERCISE_DB_LOG_MESSAGES, EXERCISE_DB_QUERY, EXERCISE_DB_REQUEST_ATTEMPTS, EXERCISE_DB_RETRY_DELAYS_MS, EXERCISE_DB_TRANSLATION_REQUEST, EXERCISE_DB_TRANSLATION_SYSTEM_PROMPT, FEED_MEDIA_TYPES, GEMINI_API_URL, GEMINI_MODEL, GEMINI_REQUEST_ATTEMPTS, GEMINI_RETRY_DELAYS_MS, PASSWORD_HASH_ROUNDS, PASSWORD_RESET_TOKEN_TTL_MS, SEED_EXERCISES } from '../../constants'

function parseJsonObject(text: string): Record<string, unknown> {
  const cleaned = text.replace(/```(?:json)?/gi, '').trim()
  try {
    const parsed: unknown = JSON.parse(cleaned)
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) return parsed as Record<string, unknown>
  } catch { /* Providers may wrap valid JSON in explanatory text. */ }

  let start = -1
  let depth = 0
  let inString = false
  let escaped = false
  for (let index = 0; index < cleaned.length; index += 1) {
    const character = cleaned[index]
    if (start < 0) {
      if (character === '{') { start = index; depth = 1 }
      continue
    }
    if (inString) {
      if (escaped) escaped = false
      else if (character === '\\') escaped = true
      else if (character === '"') inString = false
      continue
    }
    if (character === '"') inString = true
    else if (character === '{') depth += 1
    else if (character === '}') {
      depth -= 1
      if (depth === 0) {
        try {
          const parsed: unknown = JSON.parse(cleaned.slice(start, index + 1))
          if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) return parsed as Record<string, unknown>
        } catch { /* Continue looking for the next complete JSON object. */ }
        start = -1
      }
    }
  }
  throw new ServiceUnavailableException(BACKEND_TEXT.text026)
}

@Injectable()
export class AppService {
  constructor(private readonly prisma: PrismaService, private readonly redis: RedisService, private readonly events: EventsService, private readonly jwt: JwtService, private readonly wger: WgerService, private readonly feedGateway: FeedGateway, private readonly storage: ObjectStorageService) {}

  health() { return { status: 'ok', services: { api: 'ok' } } }

  async trainingDay(userId: string) {
    const user = await this.prisma.user.findUnique({ where: { id: userId }, select: { createdAt: true, trainingDay: true } })
    if (!user) throw new NotFoundException(BACKEND_TEXT.text004)
    const moscowDateNumber = (date: Date) => {
      const parts = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Moscow', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(date)
      const values = Object.fromEntries(parts.map((part) => [part.type, part.value]))
      return Date.UTC(Number(values.year), Number(values.month) - 1, Number(values.day))
    }
    const day = Math.max(1, Math.floor((moscowDateNumber(new Date()) - moscowDateNumber(user.createdAt)) / 86_400_000) + 1)
    if (day > user.trainingDay) {
      await this.prisma.user.updateMany({ where: { id: userId, trainingDay: { lt: day } }, data: { trainingDay: day } })
    }
    return { day, registeredAt: user.createdAt }
  }

  async login(identifier: string, password: string) {
    const login = identifier.trim().toLowerCase()
    const digits = identifier.replace(/\D/g, '')
    const where: Prisma.UserWhereInput[] = login.includes('@')
      ? [{ email: login }]
      : /^\+?[\d\s()-]+$/.test(identifier.trim()) && digits.length >= 7
        ? [{ phone: digits }]
        : [{ username: login }]
    const user = await this.prisma.user.findFirst({ where: { OR: where } })
    if (!user || !(await bcrypt.compare(password, user.password))) throw new UnauthorizedException(BACKEND_TEXT.text005)
    const accessToken = await this.jwt.signAsync({ sub: user.id, email: user.email }, { expiresIn: AUTH_TOKEN_TTL.access })
    const refreshToken = await this.jwt.signAsync({ sub: user.id, type: 'refresh' }, { expiresIn: AUTH_TOKEN_TTL.refresh })
    return { accessToken, refreshToken, user: this.toProfile(user) }
  }

  async register(fullName: string, email: string | undefined, password: string, username?: string, phone?: string) {
    const normalizedEmail = email?.trim().toLowerCase() || undefined
    const normalizedUsername = username?.trim().toLowerCase() || undefined
    const normalizedPhone = phone ? phone.replace(/\D/g, '') : undefined
    if (!fullName?.trim()) throw new ConflictException(BACKEND_TEXT.text006)
    if (!normalizedEmail && !normalizedUsername && !normalizedPhone) throw new ConflictException(BACKEND_TEXT.text007)
    if (normalizedEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) throw new ConflictException(BACKEND_TEXT.text008)
    if (normalizedUsername && !/^[a-z0-9._-]{3,30}$/.test(normalizedUsername)) throw new ConflictException(BACKEND_TEXT.text009)
    if (normalizedPhone && (normalizedPhone.length < 7 || normalizedPhone.length > 15)) throw new ConflictException(BACKEND_TEXT.text010)
    if (password.length < 8) throw new ConflictException(BACKEND_TEXT.text011)
    const lookup: Prisma.UserWhereInput[] = []
    if (normalizedEmail) lookup.push({ email: normalizedEmail })
    if (normalizedUsername) lookup.push({ username: normalizedUsername })
    if (normalizedPhone) lookup.push({ phone: normalizedPhone })
    if (await this.prisma.user.findFirst({ where: { OR: lookup } })) throw new ConflictException(BACKEND_TEXT.text012)
    const user = await this.prisma.user.create({ data: { fullName: fullName.trim(), email: normalizedEmail, username: normalizedUsername, phone: normalizedPhone, password: await bcrypt.hash(password, PASSWORD_HASH_ROUNDS) } })
    const accessToken = await this.jwt.signAsync({ sub: user.id, email: user.email }, { expiresIn: AUTH_TOKEN_TTL.access })
    const refreshToken = await this.jwt.signAsync({ sub: user.id, type: 'refresh' }, { expiresIn: AUTH_TOKEN_TTL.refresh })
    return { accessToken, refreshToken, user: this.toProfile(user) }
  }

  async requestPasswordReset(email: string) {
    const normalizedEmail = email?.trim().toLowerCase()
    if (!normalizedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) throw new BadRequestException(BACKEND_TEXT.text013)
    const user = await this.prisma.user.findUnique({ where: { email: normalizedEmail } })
    // Keep response identical for known and unknown addresses to prevent account enumeration.
    if (!user) return { message: BACKEND_TEXT.text014 }
    const host = process.env.SMTP_HOST
    const from = process.env.SMTP_FROM
    if (!host || !from) throw new ServiceUnavailableException(BACKEND_TEXT.text015)
    const token = randomBytes(32).toString('hex')
    const tokenHash = createHash('sha256').update(token).digest('hex')
    await this.prisma.passwordResetToken.deleteMany({ where: { userId: user.id } })
    await this.prisma.passwordResetToken.create({ data: { tokenHash, userId: user.id, expiresAt: new Date(Date.now() + PASSWORD_RESET_TOKEN_TTL_MS) } })
    const appUrl = process.env.CLIENT_APP_URL ?? DEFAULT_CLIENT_APP_URL
    const link = `${appUrl}/?resetToken=${encodeURIComponent(token)}`
    const transporter = nodemailer.createTransport({
      host,
      port: Number(process.env.SMTP_PORT ?? 587),
      secure: process.env.SMTP_SECURE === 'true',
      auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASSWORD ?? '' } : undefined,
    })
    try {
      await transporter.sendMail({ from, to: normalizedEmail, subject: BACKEND_TEXT.text016, text: BACKEND_TEXT.passwordResetEmailText(link), html: BACKEND_TEXT.passwordResetEmailHtml(link) })
    } catch {
      await this.prisma.passwordResetToken.deleteMany({ where: { tokenHash } })
      throw new ServiceUnavailableException(BACKEND_TEXT.text017)
    }
    return { message: BACKEND_TEXT.text014 }
  }

  async resetPassword(token: string, password: string) {
    if (!token || typeof password !== 'string' || password.length < 8) throw new BadRequestException(BACKEND_TEXT.text018)
    const tokenHash = createHash('sha256').update(token).digest('hex')
    const record = await this.prisma.passwordResetToken.findUnique({ where: { tokenHash } })
    if (!record || record.expiresAt <= new Date()) {
      if (record) await this.prisma.passwordResetToken.delete({ where: { id: record.id } })
      throw new BadRequestException(BACKEND_TEXT.text019)
    }
    await this.prisma.$transaction([
      this.prisma.user.update({ where: { id: record.userId }, data: { password: await bcrypt.hash(password, PASSWORD_HASH_ROUNDS) } }),
      this.prisma.passwordResetToken.deleteMany({ where: { userId: record.userId } }),
    ])
    return { message: BACKEND_TEXT.text020 }
  }

  async profile(userId?: string) {
    const cacheKey = `profile:${userId ?? 'demo'}`
    const cached = await this.redis.get<Record<string, unknown>>(cacheKey)
    if (cached) return cached
    const user = userId ? await this.prisma.user.findUnique({ where: { id: userId } }) : DEMO_USER_ID ? await this.prisma.user.findUnique({ where: { id: DEMO_USER_ID } }) : await this.prisma.user.findFirst()
    if (!user) return { id: 'demo', fullName: BACKEND_TEXT.text021, email: 'anna@example.com', gender: '', avatarUrl: null, height: 0, weight: 0, age: 0, level: 'prepared', role: 'athlete', searchVisible: false }
    const result = this.toProfile(user)
    await this.redis.set(cacheKey, result)
    return result
  }

  async updateProfile(data: Record<string, unknown>, userId?: string) {
    const user = await this.resolveUser(userId)
    const profileData = this.profileData(data)
    if (user.role === 'administrator') delete profileData.role
    const result = await this.prisma.user.update({ where: { id: user.id }, data: profileData })
    if (typeof data.weight === 'number' && Number.isFinite(data.weight) && data.weight > 0) {
      await this.prisma.weightEntry.create({ data: { userId: user.id, weight: data.weight } })
    }
    await this.redis.set(`profile:${user.id}`, this.toProfile(result))
    return this.toProfile(result)
  }

  async updateAvatar(userId: string, file?: { mimetype: string; buffer: Buffer }) {
    if (!file) throw new BadRequestException(BACKEND_TEXT.text022)
    const extension = AVATAR_MEDIA_TYPES[file.mimetype]
    if (!extension) throw new BadRequestException(BACKEND_TEXT.text023)
    const user = await this.resolveUser(userId)
    const filename = `${randomUUID()}.${extension}`
    const mediaUrl = this.storage.enabled
      ? await this.storage.put(`avatar-${filename}`, file.buffer, file.mimetype)
      : await this.saveLocalUpload(filename, file.buffer)
    const previous = user.avatarUrl
    const result = await this.prisma.user.update({ where: { id: user.id }, data: { avatarUrl: mediaUrl } })
    if (previous?.startsWith('/uploads/') && !previous.slice(9).includes('/')) {
      await unlink(join(process.cwd(), 'uploads', previous.slice(9))).catch(() => undefined)
    }
    const profile = this.toProfile(result)
    await this.redis.set(`profile:${user.id}`, profile)
    return profile
  }

  async listExercises(group?: string) {
    const bodyPart = group ? EXERCISE_DB_BODY_PART_BY_GROUP[group] : undefined
    if (group && bodyPart) {
      const wgerExercisesPromise: Promise<WgerExercise[]> = this.wger.listExercises(group).catch((error) => {
          console.warn(BACKEND_ERRORS.wgerFallbackRequestFailed, error instanceof Error ? error.message : BACKEND_ERRORS.exerciseDbUnknownError)
          return []
        })
      const exerciseDbPromise = this.listExerciseDbGroup(group, bodyPart).catch((error) => {
          console.warn(EXERCISE_DB_LOG_MESSAGES.requestFailed, error instanceof Error ? error.message : BACKEND_ERRORS.exerciseDbUnknownError)
          return []
        })
      const [wgerSourceExercises, exerciseDbExercises] = await Promise.all([
        wgerExercisesPromise,
        exerciseDbPromise,
      ])
      const untranslatedWger = wgerSourceExercises.filter((exercise) => !/[а-яё]/i.test(exercise.name))
      let translatedWger = wgerSourceExercises
      if (untranslatedWger.length) {
        try {
          const translations = await this.translateExerciseDbItems(untranslatedWger.map((exercise) => ({ ...exercise, instructions: [] as string[] })))
          const translatedById = new Map(translations.map((exercise) => [exercise.id, exercise.name]))
          translatedWger = wgerSourceExercises.map((exercise) => ({ ...exercise, name: translatedById.get(exercise.id) ?? exercise.name }))
        } catch (error) {
          console.warn('[exercises] wger backend translation failed', error instanceof Error ? error.message : BACKEND_ERRORS.exerciseDbUnknownError)
          translatedWger = wgerSourceExercises.filter((exercise) => /[а-яё]/i.test(exercise.name))
        }
      }
      type MergedExercise = {
        id?: string
        name: string
        muscleGroup?: string
        duration?: number
        calories?: number
        image?: string
        animationUrl?: string
        videoUrl?: string
        videoAvailable?: boolean
        [key: string]: unknown
      }
      const merged = new Map<string, MergedExercise>()
      for (const rawExercise of [...translatedWger, ...exerciseDbExercises]) {
        const exercise = rawExercise as MergedExercise
        const name = typeof exercise.name === 'string' ? exercise.name.trim() : ''
        if (!name || !/[а-яё]/i.test(name) || /[іїєґ]/i.test(name) || /\b[a-z]{2,}\b/i.test(name)) continue
        const key = name.toLocaleLowerCase()
        const previous = merged.get(key)
        merged.set(key, previous ? {
          ...previous,
          image: previous.image ?? exercise.image,
          animationUrl: previous.animationUrl ?? exercise.animationUrl,
          videoUrl: previous.videoUrl ?? exercise.videoUrl,
        } : { ...exercise, name })
      }
      return [...merged.values()]
    }
    const stored = await this.prisma.exercise.findMany({ where: group ? { muscleGroup: group } : undefined }).catch(() => [])
    const curated = SEED_EXERCISES.filter((exercise) => !group || exercise.muscleGroup === group)
    const candidates = [...new Map([...curated, ...stored].map((exercise) => [exercise.name, exercise])).values()]
    const checked = await Promise.all(candidates.map(async (exercise) => {
      try { return (await this.wger.getVideos(exercise.name)).matched ? exercise : null }
      catch { return null }
    }))
    return checked.filter((exercise): exercise is NonNullable<typeof exercise> => exercise !== null)
  }

  private async listExerciseDbGroup(group: string, bodyPart: string) {
    const cacheKey = `${EXERCISE_DB_CACHE_PREFIX}${bodyPart}${EXERCISE_DB_CACHE_SUFFIX}`
    const cached = await this.redis.get<unknown[]>(cacheKey)
    if (cached) return this.applyExerciseAnimationOverrides(cached as Array<{ name?: string; image?: string; animationUrl?: string }>)
    const url = new URL(EXERCISE_DB_API_URL)
    url.searchParams.set(EXERCISE_DB_QUERY.limitParameter, EXERCISE_DB_QUERY.limit)
    url.searchParams.set(EXERCISE_DB_QUERY.bodyParts, bodyPart)
    let payload: { data?: unknown[]; exercises?: unknown[] } | undefined
    for (let attempt = 0; attempt < EXERCISE_DB_REQUEST_ATTEMPTS; attempt += 1) {
      try {
        const response = await fetch(url, { signal: AbortSignal.timeout(20000) })
        if (!response.ok) {
          const retryable = response.status === 408 || response.status === 425 || response.status === 429 || response.status >= 500
          if (!retryable || attempt === EXERCISE_DB_REQUEST_ATTEMPTS - 1) {
            console.warn(EXERCISE_DB_LOG_MESSAGES.returnedStatus(response.status))
            return []
          }
        } else {
          const result = await response.json() as { data?: unknown[]; exercises?: unknown[] }
          if (!Array.isArray(result.data) && !Array.isArray(result.exercises)) throw new Error('ExerciseDB response has no exercise array')
          payload = result
          break
        }
      } catch (error) {
        if (attempt === EXERCISE_DB_REQUEST_ATTEMPTS - 1) {
          console.warn(EXERCISE_DB_LOG_MESSAGES.requestFailed, error instanceof Error ? error.message : BACKEND_ERRORS.exerciseDbUnknownError)
          return []
        }
      }
      await new Promise((resolve) => setTimeout(resolve, EXERCISE_DB_RETRY_DELAYS_MS[attempt] ?? 1500))
    }
    const records = payload?.data ?? payload?.exercises ?? []
    const seenNames = new Set<string>()
    const selected = records.filter((value): value is Record<string, unknown> => Boolean(value && typeof value === 'object'))
      .filter((item) => {
        const bodyParts = Array.isArray(item.bodyParts) ? item.bodyParts : []
        const targets = Array.isArray(item.targetMuscles) ? item.targetMuscles : []
        const requestedBodyParts = new Set(bodyPart.split(',').map((value) => value.trim().toLocaleLowerCase()))
        const matchesBodyPart = bodyParts.some((value) => requestedBodyParts.has(String(value).trim().toLocaleLowerCase()))
        const relevantTarget = group !== BACKEND_TEXT.text024 || targets.some((value) => /^(abs?|abdominals?|obliques?|upper abs|lower abs|core)$/i.test(String(value).trim()))
        const normalizedName = String(item.name ?? '').trim().toLocaleLowerCase()
        if (!matchesBodyPart || !relevantTarget || seenNames.has(normalizedName)) return false
        seenNames.add(normalizedName)
        return true
      })
      .filter((item) => typeof item.exerciseId === 'string' && typeof item.name === 'string' && typeof item.gifUrl === 'string')
      .map((item) => ({
        id: `exercisedb-${item.exerciseId}`,
        name: String(item.name).replace(/\b\w/g, (letter) => letter.toLocaleUpperCase('ru-RU')),
        muscleGroup: group,
        duration: 5,
        calories: 30,
        image: String(item.gifUrl),
        animationUrl: String(item.gifUrl),
        instructions: Array.isArray(item.instructions) ? item.instructions.filter((line): line is string => typeof line === 'string') : [],
        targetMuscles: Array.isArray(item.targetMuscles) ? item.targetMuscles.filter((line): line is string => typeof line === 'string') : [],
        equipments: Array.isArray(item.equipments) ? item.equipments.filter((line): line is string => typeof line === 'string') : [],
        videoAvailable: false,
      }))

    if (!selected.length) return []
    let localized: typeof selected
    try {
      localized = await this.translateExerciseDbItems(selected)
    } catch (error) {
      console.warn(BACKEND_ERRORS.exerciseDbTranslationFailed, error instanceof Error ? error.message : BACKEND_ERRORS.exerciseDbUnknownError)
      return []
    }
    const verified = await Promise.all(localized.map(async (exercise) => ({ exercise, available: await this.isExerciseImageAvailable(exercise.animationUrl) })))
    const mediaAvailable = verified.filter((item) => item.available).map((item) => item.exercise)
    await this.redis.set(cacheKey, mediaAvailable, 86400)
    return this.applyExerciseAnimationOverrides(mediaAvailable)
  }

  private async isExerciseImageAvailable(value: string | undefined) {
    if (!value) return false
    try {
      const response = await fetch(value, { headers: { Range: 'bytes=0-0' }, signal: AbortSignal.timeout(8000) })
      const contentType = response.headers.get('content-type')?.toLowerCase() ?? ''
      const available = response.ok && contentType.startsWith('image/')
      await response.body?.cancel()
      return available
    } catch {
      return false
    }
  }

  private async applyExerciseAnimationOverrides<T extends { name?: string; image?: string; animationUrl?: string }>(exercises: T[]) {
    return Promise.all(exercises.map(async (exercise) => {
      const normalizedExercise = {
        ...exercise,
        ...(exercise.image ? { image: this.toExerciseMediaPath(exercise.image) } : {}),
        ...(exercise.animationUrl ? { animationUrl: this.toExerciseMediaPath(exercise.animationUrl) } : {}),
      }
      if (!exercise.name) return normalizedExercise
      const key = `exercise-animation-alternative:${createHash('sha256').update(exercise.name.toLocaleLowerCase()).digest('hex')}`
      const imageUrl = await this.redis.get<string>(key)
      if (!imageUrl) return normalizedExercise
      const mediaUrl = this.toExerciseMediaPath(imageUrl)
      return { ...normalizedExercise, image: mediaUrl, animationUrl: mediaUrl }
    }))
  }

  private toExerciseMediaPath(value: string) {
    try {
      const url = new URL(value)
      const fileName = url.pathname.split('/').pop() ?? ''
      if (url.hostname === 'static.exercisedb.dev' && /^[a-zA-Z0-9_-]+\.gif$/i.test(fileName)) return `exercise-media/${fileName}`
    } catch { /* Keep local and non-ExerciseDB media URLs unchanged. */ }
    return value
  }

  async findExerciseAnimationFallback(exerciseName: string, failedUrl: string) {
    const cacheKey = `exercise-animation-alternative:${createHash('sha256').update(exerciseName.toLocaleLowerCase()).digest('hex')}`
    const cached = await this.redis.get<string>(cacheKey)
    if (cached && cached !== failedUrl) return { url: cached }
    try {
      const text = await this.generateWithGigaChat(
        'Найди в открытых каталогах прямые ссылки на медиа, соответствующее упражнению. Подойдут GIF-анимация или статичное фото (JPEG, PNG, WebP). Не придумывай URL. Ответь только URL-ами по одному на строку, максимум 8.',
        `Найди альтернативное медиа, точно показывающее упражнение «${exerciseName}». Сначала ищи GIF-анимацию, затем фото. Не возвращай эту ссылку: ${failedUrl}. Ищи ExerciseDB, wger и другие открытые каталоги упражнений.`,
        0.1,
        700,
      )
      const candidates = [...new Set(text.match(/https:\/\/[^\s<>"']+/g)?.map((url) => url.replace(/[),.;]+$/, '')) ?? [])]
        .filter((url) => url !== failedUrl)
      for (const url of candidates) {
        try {
          const response = await fetch(url, { headers: { Range: 'bytes=0-0' }, signal: AbortSignal.timeout(8000) })
          const contentType = response.headers.get('content-type')?.toLowerCase() ?? ''
          if (!response.ok || !contentType.startsWith('image/') || !/(gif|jpeg|png|webp)/.test(contentType)) continue
          await response.body?.cancel()
          await this.redis.set(cacheKey, url, 60 * 60 * 24 * 30)
          return { url }
        } catch { /* Try the next GigaChat result. */ }
      }
    } catch (error) {
      console.warn('[exercises] GigaChat alternate GIF lookup failed', error instanceof Error ? error.message : BACKEND_ERRORS.exerciseDbUnknownError)
    }
    return { url: null }
  }

  private async fallbackExercises(group: string) {
    const wgerExercises = await this.wger.listExercises(group).catch((error) => {
      console.warn(BACKEND_ERRORS.wgerFallbackRequestFailed, error instanceof Error ? error.message : BACKEND_ERRORS.exerciseDbUnknownError)
      return []
    })
    if (wgerExercises.length) return wgerExercises
    const stored = await this.prisma.exercise.findMany({ where: { muscleGroup: group } }).catch(() => [])
    const curated = SEED_EXERCISES.filter((exercise) => exercise.muscleGroup === group)
    return [...new Map([...curated, ...stored].map((exercise) => [exercise.name, exercise])).values()]
  }

  private async translateExerciseDbItems<T extends { name: string; instructions: string[] }>(items: T[]): Promise<T[]> {
    const apiKey = process.env.GEMINI_API_KEY
    const translated = items.map((item) => ({ ...item }))
    const batches: number[][] = []
    let batch: number[] = []
    let batchSize = 0
    items.forEach((item, index) => {
      const size = item.name.length + item.instructions.reduce((total, line) => total + line.length, 0)
      if (batch.length && batchSize + size > 3800) { batches.push(batch); batch = []; batchSize = 0 }
      batch.push(index)
      batchSize += size
    })
    if (batch.length) batches.push(batch)

    const translateBatch = async (indexes: number[]) => {
      const source = indexes.map((index) => ({ name: items[index].name, instructions: items[index].instructions }))
      let text = ''
      let response: Response | undefined
      try {
        if (!apiKey) throw new Error('Gemini is not configured')
        const model = GEMINI_MODEL
        const requestUrl = `${GEMINI_API_URL.replace(/\/$/, '')}/v1beta/models/${encodeURIComponent(model)}:generateContent`
        const requestOptions: RequestInit = {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: EXERCISE_DB_TRANSLATION_SYSTEM_PROMPT }] },
            contents: [{ role: 'user', parts: [{ text: `${EXERCISE_DB_TRANSLATION_REQUEST}\n${JSON.stringify(source)}` }] }],
            generationConfig: { temperature: 0.1, maxOutputTokens: 6000, responseMimeType: 'application/json' },
          }),
          signal: AbortSignal.timeout(45000),
        }
        let lastRequestError: unknown
        for (let attempt = 0; attempt < GEMINI_REQUEST_ATTEMPTS; attempt += 1) {
          try {
            response = await fetch(requestUrl, requestOptions)
            if (response.ok) break
            lastRequestError = new Error(`Gemini HTTP ${response.status}`)
          } catch (error) {
            lastRequestError = error
          }
          if (attempt < GEMINI_REQUEST_ATTEMPTS - 1) {
            await new Promise((resolve) => setTimeout(resolve, GEMINI_RETRY_DELAYS_MS[attempt] ?? 1500))
          }
        }
        if (!response?.ok) throw lastRequestError ?? new Error('Gemini request failed')
        const payload = await response.json() as { candidates?: { content?: { parts?: { text?: string }[] } }[] }
        text = payload.candidates?.[0]?.content?.parts?.map((part) => part.text ?? '').join('').trim() ?? ''
        if (!text) throw new Error('Gemini returned an empty translation')
      } catch (error) {
        console.warn('[exercises] Gemini translation failed; trying Cloud.ru GigaChat', error instanceof Error ? error.message : BACKEND_ERRORS.exerciseDbUnknownError)
        text = await this.generateWithGigaChat(EXERCISE_DB_TRANSLATION_SYSTEM_PROMPT, `${EXERCISE_DB_TRANSLATION_REQUEST}\n${JSON.stringify(source)}`, 0.1, 6000)
      }
      let result: { items?: { name?: string; instructions?: string[] }[] }
      try {
        result = parseJsonObject(text) as { items?: { name?: string; instructions?: string[] }[] }
      } catch {
        console.warn('[exercises] AI provider returned no valid translation JSON object')
        throw new ServiceUnavailableException(BACKEND_TEXT.text026)
      }
      if (!Array.isArray(result.items) || !result.items.length) {
        throw new ServiceUnavailableException(BACKEND_TEXT.text026)
      }
      if (result.items.length !== indexes.length) {
        console.warn('[exercises] AI translation item count differs from request', result.items.length, indexes.length)
      }
      for (const [batchIndex, index] of indexes.entries()) {
        const name = result.items[batchIndex]?.name?.trim()
        const instructions = result.items[batchIndex]?.instructions
        if (!name) continue
        // Cyrillic Russian is required. Explicit Ukrainian letters and unlocalized
        // Latin exercise names indicate the model ignored the ru-RU instruction.
        if (/[іїєґ]/i.test(name) || !/[а-яё]/i.test(name) || /\b[a-z]{2,}\b/i.test(name)) {
          continue
        }
        const nameOverrides: Record<string, string> = {
          'plank power point': BACKEND_TEXT.text029,
          'cable side bend with bosu ball': BACKEND_TEXT.text030,
          'band bicycle crunch': BACKEND_TEXT.text031,
        }
        translated[index].name = (nameOverrides[items[index].name.toLocaleLowerCase()] ?? name)
          .replace(/\bBosu\b/gi, BACKEND_TEXT.text032)
          .replace(/\bPower Point\b/gi, BACKEND_TEXT.text033)
        if (Array.isArray(instructions) && instructions.length === items[index].instructions.length && instructions.every((line) => typeof line === 'string' && line.trim() && !/[іїєґ]/i.test(line) && /[а-яё]/i.test(line) && !/\b[a-z]{2,}\b/i.test(line))) {
          translated[index].instructions = instructions.map((line) => line.trim())
        }
      }
    }

    for (let offset = 0; offset < batches.length; offset += 4) {
      await Promise.all(batches.slice(offset, offset + 4).map(translateBatch))
    }
    return translated
  }

  async saveCustom(title: string, content: string, userId?: string) {
    const user = await this.resolveUser(userId)
    const workout = await this.prisma.workout.create({ data: { userId: user.id, title: title.trim(), content: content.trim() } })
    await this.events.publish('training.created', { workoutId: workout.id, userId: user.id })
    return workout
  }

  async customTrainings(userId?: string) {
    const user = await this.resolveUser(userId)
    return this.prisma.workout.findMany({
      where: { userId: user.id, exerciseId: null, completedAt: null },
      select: { id: true, title: true, content: true, createdAt: true },
      orderBy: { createdAt: 'desc' },
    })
  }

  async updateCustomTraining(id: string, title: string, content: string, userId?: string) {
    const user = await this.resolveUser(userId)
    const workout = await this.prisma.workout.findFirst({ where: { id, userId: user.id, exerciseId: null, completedAt: null } })
    if (!workout) throw new NotFoundException(BACKEND_TEXT.text034)
    const updated = await this.prisma.workout.update({
      where: { id: workout.id },
      data: { title: title.trim(), content: content.trim() },
      select: { id: true, title: true, content: true, createdAt: true },
    })
    await this.events.publish('training.updated', { workoutId: updated.id, userId: user.id })
    return updated
  }

  async complete(exerciseId: string, duration: number, userId?: string, exerciseTitle?: string) {
    const user = await this.resolveUser(userId)
    const exercise = await this.prisma.exercise.findUnique({ where: { id: exerciseId } })
    const workout = await this.prisma.workout.create({ data: { userId: user.id, exerciseId: exercise?.id, title: exercise?.name ?? exerciseTitle?.trim() ?? BACKEND_TEXT.text035, duration, completedAt: new Date() } })
    await this.events.publish('training.completed', { workoutId: workout.id, userId: user.id, duration })
    return workout
  }

  async completeCustomTraining(id: string, duration: number | undefined, userId?: string) {
    const user = await this.resolveUser(userId)
    const workout = await this.prisma.workout.findFirst({ where: { id, userId: user.id, exerciseId: null, completedAt: null } })
    if (!workout) throw new NotFoundException(BACKEND_TEXT.text034)
    const minutes = typeof duration === 'number' && Number.isFinite(duration) && duration > 0 ? Math.round(duration) : 0
    const updated = await this.prisma.workout.update({ where: { id: workout.id }, data: { completedAt: new Date(), duration: minutes } })
    await this.events.publish('training.completed', { workoutId: updated.id, userId: user.id, duration: minutes })
    return updated
  }

  async progress(userId?: string) {
    const user = await this.resolveUser(userId)
    const workouts = await this.prisma.workout.findMany({
      where: { userId: user.id, completedAt: { not: null } },
      include: { exercise: { select: { calories: true } } },
      orderBy: { completedAt: 'desc' },
    })
    const weightEntries = await this.prisma.weightEntry.findMany({
      where: { userId: user.id },
      orderBy: { recordedAt: 'asc' },
      select: { id: true, weight: true, recordedAt: true },
    })
    return {
      completed: workouts.length,
      totalMinutes: workouts.reduce((sum, workout) => sum + workout.duration, 0),
      currentWeight: user.weight,
      weightEntries,
      workouts: workouts.map(({ exercise, ...workout }) => ({ ...workout, calories: exercise?.calories ?? 0 })),
    }
  }

  async messages(userId?: string) {
    const user = await this.resolveUser(userId)
    return this.prisma.chatMessage.findMany({ where: { userId: user.id }, orderBy: { createdAt: 'asc' } })
  }

  async chatSuggestions(userId?: string) {
    const user = await this.resolveUser(userId)
    const sinceSevenDays = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)
    const sinceMonth = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)
    const [totalWorkouts, recentWeekWorkouts, recentMonthWorkouts, weightEntries] = await Promise.all([
      this.prisma.workout.count({ where: { userId: user.id, completedAt: { not: null } } }),
      this.prisma.workout.count({ where: { userId: user.id, completedAt: { gte: sinceSevenDays } } }),
      this.prisma.workout.count({ where: { userId: user.id, completedAt: { gte: sinceMonth } } }),
      this.prisma.weightEntry.count({ where: { userId: user.id } }),
    ])
    return getProgressSuggestions({ totalWorkouts, recentWeekWorkouts, recentMonthWorkouts, hasWeightEntries: weightEntries > 0 })
  }

  async sendMessage(content: string, userId?: string, requestedMode: ChatAgentMode | 'coach' = 'exercise') {
    const prompt = content.trim()
    if (!prompt) throw new ConflictException(BACKEND_TEXT.text036)
    if (prompt.length > 4000) throw new ConflictException(BACKEND_TEXT.text037)
    const user = await this.resolveUser(userId)
    const previous = await this.prisma.chatMessage.findMany({ where: { userId: user.id }, orderBy: { createdAt: 'desc' }, take: 18 })
    const history = [...previous.reverse(), { role: 'user', content: prompt }]
      .filter((message) => message.role === 'user' || message.role === 'assistant')
      .map((message) => ({ role: message.role === 'assistant' ? 'model' : 'user', parts: [{ text: message.content }] }))

    const mode: ChatAgentMode = requestedMode === 'coach' ? 'exercise' : requestedMode
    const systemPrompt = mode === 'planner' ? BACKEND_TEXT.chatPlannerPrompt
      : mode === 'progress' ? BACKEND_TEXT.chatProgressPrompt
        : mode === 'guide' ? BACKEND_TEXT.chatGuidePrompt
          : BACKEND_TEXT.chatExercisePrompt
    const profileContext = [
      `Уровень подготовки: ${user.level}.`,
      user.age > 0 ? `Возраст: ${user.age}.` : '',
      user.height > 0 ? `Рост: ${user.height} см.` : '',
      user.weight > 0 ? `Текущий вес профиля: ${user.weight} кг.` : '',
      'Цель пользователя в профиле не сохранена. Если пользователь ещё не называл цель в доступной истории, спроси, чего он хочет достичь; не придумывай цель и оборудование.',
    ].filter(Boolean).join('\n')
    const result = await runChatRagGraph({ mode, userId: user.id, prompt, history: history as ChatHistory, systemPrompt, profileContext }, {
      retrieveExercises: async (query) => {
        const retrieved = await this.prisma.exercise.findMany({ take: 250, select: { name: true, muscleGroup: true, duration: true, calories: true }, orderBy: { name: 'asc' } }).catch(() => [])
        const exercises = rankExercises(query, retrieved.length ? retrieved : SEED_EXERCISES)
        return `Найденные упражнения из каталога (лексический поиск по имени и группе мышц): ${JSON.stringify(exercises.map((exercise) => ({ name: exercise.name, muscleGroup: exercise.muscleGroup, durationMinutes: exercise.duration, calories: exercise.calories })))}`
      },
      retrievePlannerData: async (id) => {
        const [workouts, weights] = await Promise.all([
          this.prisma.workout.findMany({ where: { userId: id, completedAt: { not: null } }, orderBy: { completedAt: 'desc' }, take: 20, select: { title: true, duration: true, completedAt: true } }),
          this.prisma.weightEntry.findMany({ where: { userId: id }, orderBy: { recordedAt: 'desc' }, take: 8, select: { weight: true, recordedAt: true } }),
        ])
        return `Последние завершённые тренировки (до 20): ${JSON.stringify(workouts)}\nПоследние записи веса (до 8): ${JSON.stringify(weights)}`
      },
      retrieveProgressData: async (id) => {
        const [total, workouts, weights] = await Promise.all([
          this.prisma.workout.count({ where: { userId: id, completedAt: { not: null } } }),
          this.prisma.workout.findMany({ where: { userId: id, completedAt: { not: null } }, orderBy: { completedAt: 'desc' }, take: 20, select: { title: true, duration: true, completedAt: true } }),
          this.prisma.weightEntry.findMany({ where: { userId: id }, orderBy: { recordedAt: 'desc' }, take: 8, select: { weight: true, recordedAt: true } }),
        ])
        return `Всего завершённых тренировок: ${total}. Последние тренировки (до 20): ${JSON.stringify(workouts)}\nПоследние записи веса (до 8): ${JSON.stringify(weights)}`
      },
      retrieveGuide: (query) => `Найденные справочные фрагменты приложения:\n${retrieveAppKnowledge(query).join('\n')}`,
      generate: async ({ history: messages, systemPrompt: promptForMode, profileContext: profile, retrievedContext }) => {
        const effectiveSystemPrompt = `${promptForMode}\n\nДанные профиля пользователя:\n${profile}\n\nКонтекст, найденный retrieval-узлом графа:\n${retrievedContext}`
        try {
          const apiKey = process.env.GEMINI_API_KEY
          if (!apiKey) throw new Error('Gemini is not configured')
          const response = await fetch(`${GEMINI_API_URL.replace(/\/$/, '')}/v1beta/models/${encodeURIComponent(GEMINI_MODEL)}:generateContent`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
            body: JSON.stringify({ systemInstruction: { parts: [{ text: effectiveSystemPrompt }] }, contents: messages, generationConfig: { temperature: 0.7, maxOutputTokens: 700 } }),
            signal: AbortSignal.timeout(30000),
          })
          if (!response.ok) throw new Error(`Gemini HTTP ${response.status}`)
          const data = await response.json() as { candidates?: { content?: { parts?: { text?: string }[] } }[] }
          const answer = data.candidates?.[0]?.content?.parts?.map((part) => part.text ?? '').join('').trim()
          if (!answer) throw new Error('Gemini returned an empty reply')
          return answer
        } catch (error) {
          console.warn('[chat] Gemini failed; trying GigaChat', error instanceof Error ? error.message : BACKEND_ERRORS.exerciseDbUnknownError)
          try {
            return await this.generateWithGigaChat(effectiveSystemPrompt, messages.map((message) => `${message.role === 'model' ? 'Ассистент' : 'Пользователь'}: ${message.parts[0].text}`).join('\n'), 0.7, 700)
          } catch (fallbackError) {
            console.error('[chat] GigaChat fallback failed', fallbackError instanceof Error ? fallbackError.message : BACKEND_ERRORS.exerciseDbUnknownError)
            throw new ServiceUnavailableException(BACKEND_TEXT.text044)
          }
        }
      },
    })
    const reply = result.reply

    await this.prisma.chatMessage.create({ data: { userId: user.id, role: 'user', content: prompt } })
    await this.events.publish('chat.message.created', { userId: user.id })
    return this.prisma.chatMessage.create({ data: { userId: user.id, role: 'assistant', content: reply } })
  }

  private async generateWithGigaChat(systemPrompt: string, userPrompt: string, temperature: number, maxTokens: number) {
    if (!CLOUDRU_API_KEY) throw new ServiceUnavailableException(BACKEND_TEXT.text044)
    const response = await fetch(`${CLOUDRU_API_URL.replace(/\/$/, '')}/chat/completions`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${CLOUDRU_API_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ model: CLOUDRU_GIGACHAT_MODEL, max_tokens: maxTokens, temperature, presence_penalty: 0, top_p: 0.95, messages: [{ role: 'system', content: systemPrompt }, { role: 'user', content: userPrompt }] }),
      signal: AbortSignal.timeout(45000),
    })
    if (!response.ok) {
      console.error('[ai] Cloud.ru GigaChat request failed', response.status)
      throw new ServiceUnavailableException(BACKEND_TEXT.text044)
    }
    const payload = await response.json() as { choices?: { message?: { content?: string } }[] }
    const text = payload.choices?.[0]?.message?.content?.trim()
    if (!text) throw new ServiceUnavailableException(BACKEND_TEXT.text044)
    return text
  }

  async listFeed(guestId: string, userId?: string) {
    const posts = await this.prisma.feedPost.findMany({
      include: { user: { select: { id: true, fullName: true, avatarUrl: true } }, reactions: true },
      orderBy: { createdAt: 'desc' },
      take: 100,
    })
    return posts.map(({ user, reactions, ...post }) => {
      const reactionCounts: Record<string, number> = {}
      for (const item of reactions) reactionCounts[item.reaction] = (reactionCounts[item.reaction] ?? 0) + 1
      const own = reactions.find((item) => userId ? item.userId === userId : item.guestId === guestId)
      return { ...post, author: user, reactionCounts, myReaction: own?.reaction ?? null }
    })
  }

  async createFeedPost(userId: string, content: string, file?: { mimetype: string; buffer: Buffer }) {
    const message = content.trim()
    if (!message && !file) throw new BadRequestException(BACKEND_TEXT.text045)
    if (message.length > 3000) throw new BadRequestException(BACKEND_TEXT.text046)

    let mediaUrl: string | undefined
    let mediaType: string | undefined
    if (file) {
      const extension = FEED_MEDIA_TYPES[file.mimetype]
      if (!extension) throw new BadRequestException(BACKEND_TEXT.text047)
      const filename = `${randomUUID()}.${extension}`
      mediaUrl = this.storage.enabled
        ? await this.storage.put(`feed-${filename}`, file.buffer, file.mimetype)
        : await this.saveLocalUpload(filename, file.buffer)
      mediaType = file.mimetype.startsWith('image/') ? 'image' : 'video'
    }

    const post = await this.prisma.feedPost.create({
      data: { userId, content: message, mediaUrl, mediaType },
      include: { user: { select: { id: true, fullName: true, avatarUrl: true } } },
    })
    await this.events.publish('feed.post.created', { postId: post.id, userId })
    this.feedGateway.broadcast('post', post.id)
    return { ...post, reactionCounts: {}, myReaction: null }
  }

  private async saveLocalUpload(filename: string, buffer: Buffer) {
    const uploadDirectory = join(process.cwd(), 'uploads')
    await mkdir(uploadDirectory, { recursive: true })
    await writeFile(join(uploadDirectory, filename), buffer, { flag: 'wx' })
    return `/uploads/${filename}`
  }

  async reactToFeedPost(postId: string, reaction: string, guestId: string, userId?: string) {
    if (reaction.length > 32 || !/[\p{Extended_Pictographic}\p{Regional_Indicator}\u20e3]/u.test(reaction)) throw new BadRequestException(BACKEND_TEXT.text048)
    if (!userId && !/^[a-zA-Z0-9-]{8,80}$/.test(guestId)) throw new BadRequestException(BACKEND_TEXT.text049)
    const post = await this.prisma.feedPost.findUnique({ where: { id: postId }, select: { id: true } })
    if (!post) throw new NotFoundException(BACKEND_TEXT.text050)

    const actor = userId ? { userId } : { guestId }
    const existing = await this.prisma.feedReaction.findFirst({ where: { postId, ...actor } })
    if (existing?.reaction === reaction) {
      await this.prisma.feedReaction.delete({ where: { id: existing.id } })
      await this.events.publish('feed.reaction.removed', { postId, userId, guestId: userId ? undefined : guestId })
      this.feedGateway.broadcast('reaction', postId)
      return { postId, reaction: null }
    }
    const saved = existing
      ? await this.prisma.feedReaction.update({ where: { id: existing.id }, data: { reaction } })
      : await this.prisma.feedReaction.create({ data: { postId, ...actor, reaction } })
    await this.events.publish('feed.reaction.created', { postId, userId, guestId: userId ? undefined : guestId, reaction })
    this.feedGateway.broadcast('reaction', postId)
    return { postId, reaction: saved.reaction }
  }

  async checkout(plan: string) { return { checkoutUrl: `/premium?plan=${encodeURIComponent(plan)}` } }

  private async resolveUser(userId?: string) {
    const user = userId ? await this.prisma.user.findUnique({ where: { id: userId } }) : DEMO_USER_ID ? await this.prisma.user.findUnique({ where: { id: DEMO_USER_ID } }) : await this.prisma.user.findFirst()
    if (!user) throw new NotFoundException(BACKEND_TEXT.text051)
    return user
  }

  private profileData(data: Record<string, unknown>): Prisma.UserUpdateInput {
    const update: Prisma.UserUpdateInput = {}
    if (typeof data.fullName === 'string') update.fullName = data.fullName.trim()
    if (typeof data.email === 'string') update.email = data.email.trim().toLowerCase()
    if (typeof data.gender === 'string') update.gender = data.gender.trim()
    if (typeof data.avatarUrl === 'string') update.avatarUrl = data.avatarUrl.trim() || null
    if (typeof data.height === 'number' && Number.isFinite(data.height)) update.height = data.height
    if (typeof data.weight === 'number' && Number.isFinite(data.weight)) update.weight = data.weight
    if (typeof data.age === 'number' && Number.isInteger(data.age)) update.age = data.age
    if (data.level === 'beginner' || data.level === 'prepared' || data.level === 'pro') update.level = data.level
    if (data.role === 'athlete' || data.role === 'trainer') update.role = data.role
    if (typeof data.searchVisible === 'boolean') update.searchVisible = data.searchVisible
    return update
  }

  private toProfile(user: { id: string; fullName: string; email: string | null; gender: string; avatarUrl: string | null; height: number; weight: number; age: number; level: string; role: string; searchVisible: boolean }) {
    const { id, fullName, email, gender, avatarUrl, height, weight, age, level, role, searchVisible } = user
    return { id, fullName, email: email ?? '', gender, avatarUrl: avatarUrl ?? null, height, weight, age, level, role, searchVisible }
  }
}
