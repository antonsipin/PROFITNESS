import * as SecureStore from 'expo-secure-store'

export const API_URL = (process.env.EXPO_PUBLIC_API_URL ?? '').replace(/\/$/, '')
let accessToken: string | null = null
let sessionRestored = false

export async function restoreSession() {
  accessToken = await SecureStore.getItemAsync('accessToken')
  sessionRestored = true
  return accessToken !== null
}

export async function clearSession() {
  accessToken = null
  sessionRestored = true
  await Promise.all([SecureStore.deleteItemAsync('accessToken'), SecureStore.deleteItemAsync('refreshToken')])
}

export async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  if (!sessionRestored) await restoreSession()
  if (!API_URL) throw new Error('Укажите EXPO_PUBLIC_API_URL в mobile/.env')
  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: { 'Content-Type': 'application/json', ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}), ...options.headers },
  })
  const body = response.status === 204 ? undefined : await response.json().catch(() => ({}))
  if (!response.ok) throw new Error(typeof body?.message === 'string' ? body.message : 'Не удалось выполнить запрос')
  return body as T
}

export async function login(identifier: string, password: string) {
  const result = await request<{ accessToken: string; refreshToken: string; user: UserProfile }>('/auth/login', {
    method: 'POST', body: JSON.stringify({ identifier, password }),
  })
  accessToken = result.accessToken
  await Promise.all([SecureStore.setItemAsync('accessToken', result.accessToken), SecureStore.setItemAsync('refreshToken', result.refreshToken)])
  return result.user
}

export async function logout() {
  try { await request('/auth/logout', { method: 'POST' }) } finally { await clearSession() }
}

export type UserProfile = { id: string; fullName: string; email: string; level: string; avatarUrl: string | null; height: number; weight: number; age: number }
export type Exercise = { id: string; name: string; muscleGroup: string; duration: number; calories: number; image?: string }
export type FeedPost = { id: string; content: string; mediaUrl: string | null; createdAt: string; author: { fullName: string }; reactionCounts: Record<string, number> }

export function isRussianExerciseName(name: string) {
  return /[а-яё]/i.test(name) && !/[іїєґ]/i.test(name) && !/\b[a-z]{2,}\b/i.test(name)
}
