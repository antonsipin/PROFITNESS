import type { FeedReaction, Group, TrainingLevel } from './Types'
export type { Group, Screen, TrainingLevel } from './Types'

export const API_URL = import.meta.env.VITE_API_URL
export const HERO_IMAGE = '/images/gym-hero.png'

export const TRAINING_LEVELS: { value: TrainingLevel; label: string }[] = [
  { value: 'beginner', label: 'Новичок' },
  { value: 'prepared', label: 'Подготовленный' },
  { value: 'pro', label: 'Профи' },
]
export const TRAINING_LEVEL_NAMES: Record<TrainingLevel, string> = { beginner: 'Начинающий', prepared: 'Подготовленный', pro: 'Профи' }
export const LEVEL_CHOICES: { value: TrainingLevel; name: string; text: string }[] = [
  { value: 'beginner', name: 'Начинающий', text: 'Только начинаю тренироваться' },
  { value: 'prepared', name: 'Подготовленный', text: 'Занимаюсь регулярно' },
  { value: 'pro', name: 'Профи', text: 'Готов к высоким нагрузкам' },
]

export const LEVEL_DURATIONS: Record<TrainingLevel, number> = { beginner: 60, prepared: 180, pro: 300 }

export const MUSCLE_GROUPS: { name: Group; meta: string }[] = [
  { name: 'Все тело', meta: '3 упражнения' },
  { name: 'Грудь', meta: 'Анимация и инструкции' },
  { name: 'Спина', meta: 'Анимация и инструкции' },
  { name: 'Ноги', meta: 'Анимация и инструкции' },
  { name: 'Икры', meta: 'Анимация и инструкции' },
  { name: 'Руки', meta: 'Анимация и инструкции' },
  { name: 'Предплечья', meta: 'Анимация и инструкции' },
  { name: 'Пресс', meta: 'Анимация и инструкции' },
  { name: 'Плечи', meta: 'Анимация и инструкции' },
  { name: 'Шея', meta: 'Анимация и инструкции' },
  { name: 'Кардио', meta: 'Анимация и инструкции' },
]

export const APPROVED_EXERCISE_NAMES: Partial<Record<Group, string[]>> = {
  'Все тело': ['Выпады', 'Подтягивания на турнике', 'Брусья'],
}

export const API_POLL_INTERVALS = { feed: 30_000, health: 15_000 } as const
export const FEED_GUEST_STORAGE_KEY = 'pro-fitness-feed-guest-id'
export const WORKOUT_STORAGE_KEY = 'trainingLevel'
export const FEED_REACTION_OPTIONS: FeedReaction[] = ['❤️', '🔥', '👏', '💪', '😂']
