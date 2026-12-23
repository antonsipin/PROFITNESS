import { API_URL } from '../constants'
import { FRONT_ERRORS } from '../errors'
import { API_ROUTES } from '../Routs'
import type { AuthResponse, ApiHealth, ChatMessage, CustomTraining, Exercise, ExerciseVideo, ExerciseVideosResponse, FeedPost, FeedReaction, ProgressSummary, TrainingDay, TrainingLevel, UserProfile } from '../Types'
export type { AuthResponse, ApiHealth, ChatMessage, CustomTraining, Exercise, ExerciseVideo, ExerciseVideosResponse, FeedPost, FeedReaction, ProgressSummary, TrainingDay, TrainingLevel, UserProfile } from '../Types'

export const API_ORIGIN = new URL(API_URL).origin
export const getMediaUrl = (path: string) => new URL(path, `${API_ORIGIN}/`).toString()
// The catalog UI is Russian-only. Reject stale/mislocalized upstream records
// (especially Ukrainian ExerciseDB cache entries) rather than leaking them into the UI.
const isRussianExerciseName = (name: string) => /[а-яё]/i.test(name) && !/[іїєґ]/i.test(name) && !/\b[a-z]{2,}\b/i.test(name)
export const getExerciseMediaFallbackUrl = (url?: string) => {
  if (!url) return undefined
  try {
    const parsed = new URL(url)
    const fileName = parsed.hostname === 'static.exercisedb.dev' ? parsed.pathname.match(/^\/media\/([a-zA-Z0-9_-]+\.gif)$/i)?.[1] : undefined
    return fileName ? new URL(`${API_ROUTES.exerciseMedia.replace(/^\/+/, '')}/${encodeURIComponent(fileName)}`, `${API_URL.replace(/\/+$/, '')}/`).toString() : undefined
  } catch {
    return undefined
  }
}

class ApiClient {
  private accessToken: string | null = localStorage.getItem('accessToken')

  setTokens(tokens: Pick<AuthResponse, 'accessToken' | 'refreshToken'>) {
    this.accessToken = tokens.accessToken
    localStorage.setItem('accessToken', tokens.accessToken)
    localStorage.setItem('refreshToken', tokens.refreshToken)
  }

  clearTokens() {
    this.accessToken = null
    localStorage.removeItem('accessToken')
    localStorage.removeItem('refreshToken')
  }

  async request<T>(path: string, options: RequestInit = {}): Promise<T> {
    const isFormData = typeof FormData !== 'undefined' && options.body instanceof FormData
    const response = await fetch(`${API_URL}${path}`, {
      ...options,
      headers: {
        ...(!isFormData ? { 'Content-Type': 'application/json' } : {}),
        ...(this.accessToken ? { Authorization: `Bearer ${this.accessToken}` } : {}),
        ...options.headers,
      },
    })

    if (!response.ok) {
      const error = await response.json().catch(() => ({ message: FRONT_ERRORS.connection }))
      const serverMessage = typeof error.message === 'string' ? error.message : ''
      const authorizationError = response.status === 401 || /требуется авторизац|недействительн.{0,30}токен|просроченн.{0,20}токен/i.test(serverMessage)
      if (authorizationError && path !== '/auth/login') {
        if (response.status === 401) {
          this.clearTokens()
          window.dispatchEvent(new Event('auth:expired'))
        }
        throw new Error(FRONT_ERRORS.unauthorized)
      }
      throw new Error(error.message ?? FRONT_ERRORS.request)
    }

    return response.status === 204 ? (undefined as T) : response.json()
  }
}

export const api = new ApiClient()

export const systemApi = {
  health: () => api.request<ApiHealth>(API_ROUTES.health),
}

export const authApi = {
  login: (identifier: string, password: string) =>
    api.request<AuthResponse>(API_ROUTES.auth.login, {
      method: 'POST',
      body: JSON.stringify({ identifier, password }),
    }),
  register: (fullName: string, email: string, password: string, username = '', phone = '') =>
    api.request<AuthResponse>(API_ROUTES.auth.register, {
      method: 'POST',
      body: JSON.stringify({ fullName, email: email || undefined, username: username || undefined, phone: phone || undefined, password }),
    }),
  requestPasswordReset: (email: string) => api.request<{ message: string }>(API_ROUTES.auth.forgotPassword, { method: 'POST', body: JSON.stringify({ email }) }),
  resetPassword: (token: string, password: string) => api.request<void>(API_ROUTES.auth.resetPassword, { method: 'POST', body: JSON.stringify({ token, password }) }),
  oauthUrl: (provider: 'google' | 'vk' | 'yandex') => `${API_URL}${API_ROUTES.auth.oauth(provider)}`,
  logout: () => api.request<void>(API_ROUTES.auth.logout, { method: 'POST' }),
}

export const profileApi = {
  get: () => api.request<UserProfile>(API_ROUTES.profile),
  update: (profile: Partial<UserProfile>) =>
    api.request<UserProfile>(API_ROUTES.profile, { method: 'PATCH', body: JSON.stringify(profile) }),
  uploadAvatar: (file: File) => {
    const form = new FormData()
    form.append('avatar', file)
    return api.request<UserProfile>(API_ROUTES.profileAvatar, { method: 'POST', body: form })
  },
}

export const trainingApi = {
  getTrainingDay: () => api.request<TrainingDay>(API_ROUTES.trainingDay),
  listExercises: async (muscleGroup?: string) => {
    const exercises = await api.request<Exercise[]>(`${API_ROUTES.exercises}${muscleGroup ? `?muscleGroup=${encodeURIComponent(muscleGroup)}` : ''}`)
    return exercises.filter((exercise) => isRussianExerciseName(exercise.name)).map((exercise) => ({
      ...exercise,
      // Never render untranslated instructions from an upstream catalog.
      instructions: exercise.instructions?.every(isRussianExerciseName) ? exercise.instructions : [],
      // Keep ExerciseDB GIFs on their original URL; image proxies can flatten animation to one frame.
      image: exercise.image,
      animationUrl: exercise.animationUrl,
    }))
  },
  setLevel: (level: TrainingLevel) =>
    api.request<UserProfile>(API_ROUTES.profileLevel, { method: 'PATCH', body: JSON.stringify({ level }) }),
  saveCustom: (title: string, content: string) =>
    api.request(API_ROUTES.customTrainings, { method: 'POST', body: JSON.stringify({ title, content }) }),
  listCustom: () => api.request<CustomTraining[]>(API_ROUTES.customTrainings),
  updateCustom: (id: string, title: string, content: string) =>
    api.request<CustomTraining>(API_ROUTES.customTraining(id), { method: 'PATCH', body: JSON.stringify({ title, content }) }),
  completeCustom: (id: string, duration: number) =>
    api.request(API_ROUTES.completeCustomTraining(id), { method: 'POST', body: JSON.stringify({ duration }) }),
  complete: (exerciseId: string, duration: number, title?: string) =>
    api.request(API_ROUTES.completeTraining, { method: 'POST', body: JSON.stringify({ exerciseId, duration, title }) }),
  listVideos: (exerciseName: string, offset = 0, search = '') =>
    api.request<ExerciseVideosResponse>(`${API_ROUTES.exerciseVideos}?exerciseName=${encodeURIComponent(exerciseName)}&offset=${offset}${search ? `&search=${encodeURIComponent(search)}` : ''}`),
  findAnimationFallback: (exerciseName: string, failedUrl: string) =>
    api.request<{ url: string | null }>(API_ROUTES.exerciseAnimationFallback, { method: 'POST', body: JSON.stringify({ exerciseName, failedUrl }) }),
}

export const progressApi = {
  get: () => api.request<ProgressSummary>(API_ROUTES.progress),
}

export const subscriptionApi = {
  checkout: (plan: 'month' | 'quarter' | 'year') =>
    api.request<{ checkoutUrl: string }>(API_ROUTES.subscriptionCheckout, {
      method: 'POST',
      body: JSON.stringify({ plan }),
    }),
}

export const chatApi = {
  history: () => api.request<ChatMessage[]>(API_ROUTES.chatMessages),
  send: (content: string) =>
    api.request<ChatMessage>(API_ROUTES.chatMessages, { method: 'POST', body: JSON.stringify({ content }) }),
}

export const feedApi = {
  list: (guestId: string) => api.request<FeedPost[]>(`${API_ROUTES.feedPosts}?guestId=${encodeURIComponent(guestId)}`),
  create: (form: FormData) => api.request<FeedPost>(API_ROUTES.feedPosts, { method: 'POST', body: form }),
  react: (postId: string, reaction: FeedReaction, guestId: string) =>
    api.request<{ postId: string; reaction: FeedReaction | null }>(API_ROUTES.feedPostReactions(postId), {
      method: 'POST', body: JSON.stringify({ reaction, guestId }),
    }),
}
