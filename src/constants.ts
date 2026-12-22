import type { FeedReaction, Group, TrainingLevel, UserRole } from './Types'
export type { Group, Screen, TrainingLevel, UserRole } from './Types'

export const API_URL = import.meta.env.VITE_API_URL
export const HERO_IMAGE = '/images/gym-hero.png'
export const ACTIVE_WORKOUT_STORAGE_KEY = 'profitness-active-workout'
export const PROGRESS_PERIODS = [
  { value: 'day', labelKey: 'progressPeriodDay' },
  { value: 'week', labelKey: 'progressPeriodWeek' },
  { value: 'month', labelKey: 'progressPeriodMonth' },
  { value: 'halfYear', labelKey: 'progressPeriodHalfYear' },
  { value: 'year', labelKey: 'progressPeriodYear' },
] as const
export type ProgressPeriod = typeof PROGRESS_PERIODS[number]['value']

export const TRAINING_LEVELS: { value: TrainingLevel; label: string }[] = [
  { value: 'beginner', label: 'Новичок' },
  { value: 'prepared', label: 'Подготовленный' },
  { value: 'pro', label: 'Профи' },
]
export const TRAINING_LEVEL_NAMES: Record<TrainingLevel, string> = { beginner: 'Начинающий', prepared: 'Подготовленный', pro: 'Профи' }
export const USER_ROLE_NAMES: Record<UserRole, string> = { athlete: 'Спортсмен', trainer: 'Тренер', administrator: 'Администратор' }
export const LEVEL_CHOICES: { value: TrainingLevel; name: string; text: string }[] = [
  { value: 'beginner', name: 'Начинающий', text: 'Только начинаю тренироваться' },
  { value: 'prepared', name: 'Подготовленный', text: 'Занимаюсь регулярно' },
  { value: 'pro', name: 'Профи', text: 'Готов к высоким нагрузкам' },
]

export const LEVEL_DURATIONS: Record<TrainingLevel, number> = { beginner: 60, prepared: 180, pro: 300 }

export const MUSCLE_GROUP_NAMES = {
  wholeBody: 'Все тело',
  cardio: 'Кардио',
} as const

export const MUSCLE_GROUPS: { name: Group; meta: string }[] = [
  { name: MUSCLE_GROUP_NAMES.wholeBody, meta: 'Все группы мышц' },
  { name: 'Грудь', meta: 'Анимация и инструкции' },
  { name: 'Спина', meta: 'Анимация и инструкции' },
  { name: 'Ноги', meta: 'Анимация и инструкции' },
  { name: 'Икры', meta: 'Анимация и инструкции' },
  { name: 'Руки', meta: 'Анимация и инструкции' },
  { name: 'Предплечья', meta: 'Анимация и инструкции' },
  { name: 'Пресс', meta: 'Анимация и инструкции' },
  { name: 'Плечи', meta: 'Анимация и инструкции' },
  { name: 'Шея', meta: 'Анимация и инструкции' },
  { name: MUSCLE_GROUP_NAMES.cardio, meta: 'Анимация и инструкции' },
]

export const APPROVED_EXERCISE_NAMES: Partial<Record<Group, string[]>> = {
  [MUSCLE_GROUP_NAMES.wholeBody]: ['Выпады', 'Подтягивания на турнике', 'Брусья'],
}

export const TRAINING_CARD_IMAGE = {
  wholeBodyGroup: MUSCLE_GROUP_NAMES.wholeBody,
  cardioGroup: MUSCLE_GROUP_NAMES.cardio,
  wholeBodySize: 'contain',
  cardioSize: 'contain',
  focusedSize: '250% auto',
  centeredPosition: 'center',
  backgroundColor: '#111',
  backgroundRepeat: 'no-repeat, no-repeat',
  backgroundSize: '100% 100%',
  overlay: 'linear-gradient(180deg, transparent 30%, rgba(10,10,12,.85))',
  focus: {
    'Грудь': '102% 14%',
    'Спина': '96% 13%',
    'Ноги': '86% 86%',
    'Икры': '83% 106%',
    'Руки': '93% 25%',
    'Предплечья': '105% 45%',
    'Пресс': '99% 35%',
    'Плечи': '93% 5%',
    'Шея': '108% -15%',
    'Кардио': 'center',
  } satisfies Partial<Record<Group, string>>,
} as const

export const API_POLL_INTERVALS = { feed: 30_000, health: 15_000 } as const
export const FEED_GUEST_STORAGE_KEY = 'pro-fitness-feed-guest-id'
export const WORKOUT_STORAGE_KEY = 'trainingLevel'
export const FEED_REACTION_OPTIONS: FeedReaction[] = ['❤️', '🔥', '👏', '💪', '😂']
