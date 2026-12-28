import { logError } from './error-logger'
import { setAuthenticatedState } from './auth-state'
import { deleteSessionItem, getSessionItem, setSessionItem } from './session-storage'
import { APP_CONFIG } from '../constants'
import { FRONT_ERRORS } from '../errors'

export const API_URL = (process.env.EXPO_PUBLIC_API_URL ?? '').replace(/\/$/, '')

export function resolveMediaUrl(value: string | undefined) {
  if (!value) return ''
  if (/^https?:\/\//i.test(value)) return value
  return `${API_URL}${value.startsWith('/') ? '' : '/'}${value}`
}
let accessToken: string | null = null
let sessionRestored = false

export async function restoreSession() {
  accessToken = await getSessionItem(APP_CONFIG.accessTokenKey)
  sessionRestored = true
  setAuthenticatedState(accessToken !== null)
  return accessToken !== null
}

export async function clearSession() {
  accessToken = null
  sessionRestored = true
  setAuthenticatedState(false)
  await Promise.all([deleteSessionItem(APP_CONFIG.accessTokenKey), deleteSessionItem(APP_CONFIG.refreshTokenKey)])
}

export async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const method = options.method ?? 'GET'
  const safePath = path.split('?')[0]
  const isFormData = typeof FormData !== 'undefined' && options.body instanceof FormData
  try {
    if (!sessionRestored) await restoreSession()
  } catch (error) {
    await logError('session', error, { method, path: safePath })
    throw error
  }
  if (!API_URL) {
    const error = new Error(FRONT_ERRORS.apiUrlMissing)
    await logError('api', error, { method, path: safePath })
    throw error
  }
  let response: Response
  try {
    response = await fetch(`${API_URL}${path}`, {
      ...options,
      headers: { ...(!isFormData ? { 'Content-Type': 'application/json' } : {}), ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}), ...options.headers },
    })
  } catch (error) {
    await logError('network', error, { method, path: safePath })
    throw error
  }

  const body = response.status === 204 ? undefined : await response.json().catch(() => ({}))
  if (!response.ok) {
    if (response.status === 401 && accessToken) {
      accessToken = null
      setAuthenticatedState(false)
      await Promise.all([
        deleteSessionItem(APP_CONFIG.accessTokenKey).catch(() => undefined),
        deleteSessionItem(APP_CONFIG.refreshTokenKey).catch(() => undefined),
      ])
    }
    const error = new Error(typeof body?.message === 'string' ? body.message : FRONT_ERRORS.requestFailed)
    await logError('api', error, { method, path: safePath, status: response.status })
    throw error
  }
  return body as T
}

export async function login(identifier: string, password: string) {
  const result = await request<{ accessToken: string; refreshToken: string; user: UserProfile }>('/auth/login', {
    method: 'POST', body: JSON.stringify({ identifier, password }),
  })
  accessToken = result.accessToken
  setAuthenticatedState(true)
  await Promise.all([setSessionItem(APP_CONFIG.accessTokenKey, result.accessToken), setSessionItem(APP_CONFIG.refreshTokenKey, result.refreshToken)])
  return result.user
}

export async function register(fullName: string, email: string, password: string) {
  const result = await request<{ accessToken: string; refreshToken: string; user: UserProfile }>('/auth/register', { method: 'POST', body: JSON.stringify({ fullName, email, password }) })
  accessToken = result.accessToken
  setAuthenticatedState(true)
  await Promise.all([setSessionItem(APP_CONFIG.accessTokenKey, result.accessToken), setSessionItem(APP_CONFIG.refreshTokenKey, result.refreshToken)])
  return result.user
}

export async function forgotPassword(email: string) {
  return request<{ message?: string }>('/auth/forgot-password', { method: 'POST', body: JSON.stringify({ email }) })
}

export async function logout() {
  try { await request('/auth/logout', { method: 'POST' }) } finally { await clearSession() }
}

export type UserProfile = { id: string; fullName: string; email: string; level: string; avatarUrl: string | null; height: number; weight: number; age: number; role?: 'athlete' | 'trainer' | 'administrator'; searchVisible?: boolean }
export type ExerciseVideo = { id: string; exerciseName: string; url: string; provider?: 'file' | 'youtube'; isMain: boolean; duration: number | null; width: number | null; height: number | null; author: string; licenseName: string; licenseUrl: string; exerciseUrl: string }
export type Exercise = { id: string; name: string; muscleGroup: string; duration: number; calories: number; image?: string; animationUrl?: string; videoUrl?: string; instructions?: string[]; videoAvailable?: boolean }
export type FeedPost = { id: string; content: string; mediaUrl: string | null; mediaType?: 'image' | 'video' | null; createdAt: string; author: { id?: string; fullName: string; avatarUrl?: string | null }; reactionCounts: Record<string, number>; myReaction?: string | null }

export function isRussianExerciseName(name: string) {
  return /[а-яё]/i.test(name) && !/[іїєґ]/i.test(name) && !/\b[a-z]{2,}\b/i.test(name)
}
