import { CHAT_SCREEN_TEXT, HOME_DRAWER_TEXT } from './text.constants'

export const APP_CONFIG = {
  accessTokenKey: 'accessToken',
  refreshTokenKey: 'refreshToken',
  feedGuestPrefix: 'profitness-mobile',
  workoutTimerIntervalMs: 1_000,
  measurementPlaceholder: '—',
  exerciseAnimationFallbackPath: '/exercise-animation-fallback',
  exerciseVideosPath: '/exercise-videos',
  imageAsset: require('../assets/gym-hero.png'),
} as const

export const colors = {
  bg: '#fff',
  panel: '#111113',
  text: '#fff',
  ink: '#111113',
  muted: '#77797d',
  red: '#e51b23',
  line: '#dedee2',
  soft: '#f4f5f9',
} as const

export const DRAWER_ITEMS = [
  { title: HOME_DRAWER_TEXT.level, route: '/level', icon: 'trophy' },
  { title: HOME_DRAWER_TEXT.training, route: '/training', icon: 'dumbbell' },
  { title: HOME_DRAWER_TEXT.myTrainings, route: '/my-trainings', icon: 'trophy' },
  { title: HOME_DRAWER_TEXT.runningRoutes, route: '/runs', icon: 'map' },
  { title: HOME_DRAWER_TEXT.trainingReminders, route: '/reminders', icon: 'bell-ring' },
  { title: HOME_DRAWER_TEXT.createTraining, route: '/create-training', icon: 'square-pen' },
  { title: HOME_DRAWER_TEXT.premium, route: '/premium', icon: 'star' },
  { title: HOME_DRAWER_TEXT.coach, route: '/chat', icon: 'message-circle' },
] as const

export const UI_TEXT = {
  brand: 'PRO FITNESS',
  appDrawerContextError: 'useAppDrawer must be used inside AppDrawerProvider',
} as const

export const TRAINING_LEVEL_OPTIONS = [
  { value: 'beginner', title: 'НАЧИНАЮЩИЙ', detail: 'Только начинаю тренироваться', icon: '♧' },
  { value: 'prepared', title: 'ПОДГОТОВЛЕННЫЙ', detail: 'Занимаюсь регулярно', icon: '♨' },
  { value: 'pro', title: 'ПРОФИ', detail: 'Готов к высоким нагрузкам', icon: '♜' },
] as const

export const PROFILE_LEVEL_OPTIONS = [
  { value: 'beginner', label: 'Начинающий' },
  { value: 'prepared', label: 'Подготовленный' },
  { value: 'pro', label: 'Профи' },
] as const

export const PREMIUM_BENEFITS = ['Все программы тренировок', 'Персональный ИИ-тренер 24/7', 'Детальная аналитика прогресса', 'Без рекламы'] as const
export const PREMIUM_PLANS = [['month', '1 месяц'], ['quarter', '3 месяца'], ['year', '1 год']] as const
export const GUEST_WEIGHT_CHART = [34, 56, 42, 72, 49, 62, 38, 67] as const
export const GUEST_HISTORY_PLACEHOLDERS = [0, 1] as const
export const TRAINING_REMINDER_WEEKDAYS = [2, 3, 4, 5, 6, 7, 1] as const
export const CHAT_MODE_OPTIONS = [
  { id: 'exercise', title: CHAT_SCREEN_TEXT.coachMode, description: CHAT_SCREEN_TEXT.coachDescription },
  { id: 'planner', title: CHAT_SCREEN_TEXT.plannerMode, description: CHAT_SCREEN_TEXT.plannerDescription },
  { id: 'progress', title: CHAT_SCREEN_TEXT.progressMode, description: CHAT_SCREEN_TEXT.progressDescription },
  { id: 'guide', title: CHAT_SCREEN_TEXT.guideMode, description: CHAT_SCREEN_TEXT.guideDescription },
] as const
export const PROGRESS_PERIOD_OPTIONS = [
  { value: 'day', labelKey: 'day' },
  { value: 'week', labelKey: 'week' },
  { value: 'month', labelKey: 'month' },
  { value: 'halfYear', labelKey: 'halfYear' },
  { value: 'year', labelKey: 'year' },
] as const
