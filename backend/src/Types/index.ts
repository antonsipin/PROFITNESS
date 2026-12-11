export type OAuthProvider = 'google' | 'yandex' | 'vk'

export interface FeedRequest { userId?: string }
export interface FeedUpload { mimetype: string; buffer: Buffer }
export interface LoginRequest { identifier: string; password: string }
export interface RegisterRequest { fullName: string; email?: string; username?: string; phone?: string; password: string }
export interface ForgotPasswordRequest { email: string }
export interface ResetPasswordRequest { token: string; password: string }
export interface TrainingRequest { title: string; content: string }
export interface TrainingCompleteRequest { exerciseId: string; duration: number; title?: string }
export interface FeedReactionRequest { reaction: string; guestId?: string }

export interface ExerciseVideo {
  id: string; exerciseName: string; url: string; provider?: 'file' | 'youtube'; isMain: boolean
  duration: number | null; width: number | null; height: number | null
  author: string; licenseName: string; licenseUrl: string; exerciseUrl: string
}
export interface WgerTranslation { name: string }
export interface WgerVideoRecord {
  id: number; video: string; is_main?: boolean; duration?: string | number
  width?: number; height?: number; license?: number; license_title?: string; license_author?: string
}
export interface WgerExerciseInfo { id: number; translations?: WgerTranslation[]; videos?: WgerVideoRecord[] }
export interface WgerLicense { full_name?: string; short_name?: string; url?: string }
