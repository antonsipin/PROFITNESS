export type TrainingLevel = 'beginner' | 'prepared' | 'pro'
export type UserRole = 'athlete' | 'trainer' | 'administrator'
export type Screen = 'home' | 'profile' | 'level' | 'training' | 'exercises' | 'workout' | 'create' | 'premium' | 'progress' | 'feed' | 'login'
export type Group = 'Все тело' | 'Грудь' | 'Спина' | 'Ноги' | 'Руки' | 'Пресс' | 'Плечи' | 'Предплечья' | 'Икры' | 'Шея' | 'Кардио'
export type FeedReaction = string

export interface UserProfile {
  id: string; fullName: string; email: string; gender: string; avatarUrl: string | null
  height: number; weight: number; age: number; level: TrainingLevel; role: UserRole; searchVisible: boolean
}
export interface TrainingDay { day: number; registeredAt: string }
export interface AuthResponse { accessToken: string; refreshToken: string; user: UserProfile }
export interface Exercise {
  id: string; name: string; muscleGroup: string; duration: number; calories: number
  image?: string; videoAvailable?: boolean; animationUrl?: string; instructions?: string[]
  targetMuscles?: string[]; equipments?: string[]
}
export interface ExerciseVideo {
  id: string; exerciseName: string; url: string; provider?: 'file' | 'youtube'; isMain: boolean
  duration: number | null; width: number | null; height: number | null
  author: string; licenseName: string; licenseUrl: string; exerciseUrl: string
}
export interface ExerciseVideosResponse { matched: boolean; videos: ExerciseVideo[]; totalVideos: number; offset: number; nextOffset: number | null }
export interface ChatMessage { id: string; role: 'user' | 'assistant'; content: string; createdAt: string }
export interface ProgressSummary {
  completed: number; totalMinutes: number; currentWeight: number
  weightEntries: Array<{ id: string; weight: number; recordedAt: string }>
  workouts: Array<{ id: string; title: string; duration: number; calories: number; completedAt: string | null }>
}
export interface CustomTraining { id: string; title: string; content: string; createdAt: string }
export interface FeedPost {
  id: string; content: string; mediaUrl: string | null; mediaType: 'image' | 'video' | null
  createdAt: string; author: { id: string; fullName: string; avatarUrl: string | null }; reactionCounts: Record<string, number>
  myReaction: FeedReaction | null
}
export interface ApiHealth { status: string; services: { api: string } }
