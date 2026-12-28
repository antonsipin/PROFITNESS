import type { OAuthProvider } from './Types'
import { BACKEND_TEXT } from './text.constants'

export const DEMO_USER_ID = process.env.DEMO_USER_ID

export const FEED_MEDIA_TYPES: Record<string, string> = {
  'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/gif': 'gif',
  'video/mp4': 'mp4', 'video/webm': 'webm', 'video/quicktime': 'mov',
}
export const AVATAR_MEDIA_TYPES: Record<string, string> = {
  'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/gif': 'gif',
}

export const SEED_EXERCISES = [
  { id: 'wger-lunges', name: BACKEND_TEXT.text052, muscleGroup: BACKEND_TEXT.text053, duration: 5, calories: 35 },
  { id: 'wger-pull-ups', name: BACKEND_TEXT.text054, muscleGroup: BACKEND_TEXT.text053, duration: 5, calories: 45 },
  { id: 'wger-dips', name: BACKEND_TEXT.text055, muscleGroup: BACKEND_TEXT.text053, duration: 5, calories: 45 },
  { id: 'wger-dumbbell-bench', name: BACKEND_TEXT.text056, muscleGroup: BACKEND_TEXT.text057, duration: 5, calories: 40 },
  { id: 'wger-dumbbell-fly', name: BACKEND_TEXT.text058, muscleGroup: BACKEND_TEXT.text057, duration: 5, calories: 35 },
  { id: 'wger-pullover', name: BACKEND_TEXT.text059, muscleGroup: BACKEND_TEXT.text057, duration: 5, calories: 35 },
  { id: 'wger-dumbbell-row', name: BACKEND_TEXT.text060, muscleGroup: BACKEND_TEXT.text061, duration: 5, calories: 40 },
  { id: 'wger-seated-row', name: BACKEND_TEXT.text062, muscleGroup: BACKEND_TEXT.text061, duration: 5, calories: 40 },
  { id: 'wger-squat', name: BACKEND_TEXT.text063, muscleGroup: BACKEND_TEXT.text064, duration: 5, calories: 40 },
  { id: 'wger-bulgarian-squat', name: BACKEND_TEXT.text065, muscleGroup: BACKEND_TEXT.text064, duration: 5, calories: 45 },
  { id: 'wger-calf-raise', name: BACKEND_TEXT.text066, muscleGroup: BACKEND_TEXT.text064, duration: 5, calories: 25 },
  { id: 'wger-biceps-curl', name: BACKEND_TEXT.text067, muscleGroup: BACKEND_TEXT.text068, duration: 5, calories: 30 },
  { id: 'wger-french-press', name: BACKEND_TEXT.text069, muscleGroup: BACKEND_TEXT.text068, duration: 5, calories: 35 },
  { id: 'wger-hammer-curl', name: BACKEND_TEXT.text070, muscleGroup: BACKEND_TEXT.text068, duration: 5, calories: 30 },
  { id: 'wger-triceps-extension', name: BACKEND_TEXT.text071, muscleGroup: BACKEND_TEXT.text068, duration: 5, calories: 35 },
  { id: 'wger-overhead-press', name: BACKEND_TEXT.text072, muscleGroup: BACKEND_TEXT.text073, duration: 5, calories: 40 },
  { id: 'wger-lateral-raise', name: BACKEND_TEXT.text074, muscleGroup: BACKEND_TEXT.text073, duration: 5, calories: 30 },
  { id: 'wger-upright-row', name: BACKEND_TEXT.text075, muscleGroup: BACKEND_TEXT.text073, duration: 5, calories: 35 },
  { id: 'wger-reverse-fly', name: BACKEND_TEXT.text076, muscleGroup: BACKEND_TEXT.text073, duration: 5, calories: 35 },
]

export const EXERCISE_DB_BODY_PART_BY_GROUP: Record<string, string> = {
  'Грудь': 'chest', 'Спина': 'back', 'Ноги': 'upper legs', 'Руки': 'upper arms',
  'Пресс': 'waist', 'Плечи': 'shoulders', 'Предплечья': 'lower arms', 'Икры': 'lower legs',
  'Шея': 'neck', 'Кардио': 'cardio',
  'Все тело': 'chest,back,upper legs,upper arms,waist,shoulders,lower arms,lower legs,neck,cardio',
}
export const WGER_CATEGORY_BY_GROUP: Record<string, number | number[]> = {
  'Грудь': 11,
  'Спина': 12,
  'Ноги': 9,
  'Икры': 14,
  'Руки': 8,
  'Предплечья': 8,
  'Пресс': 10,
  'Плечи': 13,
  'Кардио': 15,
  'Все тело': [8, 9, 10, 11, 12, 13, 14, 15],
}
// wger language IDs: 5 = Russian (ru), 2 = English (en).
// Fetch every exercise translation and translate non-Russian names on the backend.
export const WGER_EXERCISE_LANGUAGE_IDS = { preferred: 5, fallback: 2 } as const
export const WGER_EXERCISE_CACHE_KEY = (category: number) => `wger:exercises:${category}:all-v5`
export const WGER_EXERCISE_ENDPOINT = '/exerciseinfo/'
export const WGER_EXERCISE_QUERY = { limit: '100' } as const
export const WGER_SHRUGS_EXERCISE_IDS = { generic: 'wger-570', barbell: 'wger-571' } as const
export const HTTP_ACCEPT_JSON = 'application/json'

export const WGER_API_BASE_URL = process.env.WGER_API_URL!.replace(/\/$/, '')
export const WGER_SITE_URL = process.env.WGER_SITE_URL!
export const CREATIVE_COMMONS_LICENSE_URL = process.env.CREATIVE_COMMONS_LICENSE_URL!
export const WGER_CATALOG_CACHE_KEY = 'wger:exercise-videos:v2'
export const WGER_VIDEO_CACHE_PREFIX = 'wger:video-url:v1:'
export const WGER_CACHE_TTL_SECONDS = { availableVideo: 60 * 60 * 6, unavailableVideo: 60 * 10, catalog: 60 * 60 * 12 } as const
export const WGER_VIDEO_LICENSES: Record<number, { name: string; url: string }> = {
  2: { name: 'Creative Commons Attribution Share Alike 4.0', url: CREATIVE_COMMONS_LICENSE_URL },
}

export const EXERCISE_NAME_ALIASES: Record<string, string[]> = {
  'Повороты головы': [],
  'Ягодичный мост со штангой от скамьи': ['Beckenheben'],
  'Сгибание ног сидя в тренажёре': ['Curl femoral sentado'],
  'Жим ногами в тренажёре': ['Beinpresse'],
  'Джампинг-Джек': [],
  'Приседание у стены': [],
  'Берпи': ['burpees'], 'Приседания с гантелями': ['dumbbell goblet squat', 'goblet squat'], 'Планка': ['plank'],
  'Выпады': ['dumbbell lunges standing', 'dumbbell lunges walking'], 'Жим гантелей лёжа': ['bench press kh', 'dumbbell bench press', 'benchpress dumbbells'],
  'Отжимания': ['push ups', 'push up'], 'Разводка гантелей': ['dumbbell chest fly', 'dumbbell fly', 'fly with dumbbells'],
  'Пуловер': ['cross bench dumbbell pullovers', 'dumbbell pullover'], 'Тяга гантели в наклоне': ['bent over dumbbell rows (single arm)', 'bent over dumbbell rows (two arms)'],
  'Гиперэкстензия': ['hyperextension'], 'Гиперэкстензии': ['hyperextension'], 'Подтягивания на турнике': ['pull ups', 'pull up'],
  'Брусья': ['dips', 'parallel bar dips'], 'Беговая дорожка': ['treadmill'], 'Тяга к поясу': ['seated cable row'], 'Лодочка': ['superman'],
  'Приседания': ['Accroupi', 'squat'], 'Болгарские выпады': ['bulgarian split squat', 'bulgarian squat with dumbbells'], 'Ягодичный мост': ['glute bridge'],
  'Подъёмы на носки': ['standing calf raises', 'sitting calf raises'], 'Подъём на бицепс': ['biceps curls with dumbbell'],
  'Французский жим': ['lying triceps extensions'], 'Молотки': ['hammer curls'], 'Разгибание рук': ['dumbbell triceps extension'],
  'Скручивания': ['crunches'], 'Русский твист': ['russian twist'], 'Велосипед': ['bicycle crunch'], 'Армейский жим': ['overhead press'],
  'Махи в стороны': ['dumbbell lateral raise', 'lateral raises'], 'Тяга к подбородку': ['upright row'], 'Обратная бабочка': ['bent-over lateral raises'],
  'Приседания с эспандером': ['resistance band squat', 'band squat'], 'Жим эспандера от груди': ['resistance band chest press', 'band chest press'],
  'Тяга эспандера к поясу': ['resistance band row', 'band row'], 'Боковые шаги с эспандером': ['lateral band walk', 'resistance band side steps'],
  'Сгибание рук с эспандером': ['resistance band biceps curl', 'band biceps curl'], 'Pallof-пресс с эспандером': ['pallof press', 'resistance band pallof press'],
  'Разведение эспандера перед собой': ['band pull apart', 'resistance band pull apart'],
}

export const DEFAULT_API_PORT = 3000
export const DEFAULT_CLIENT_APP_URL = process.env.CLIENT_APP_URL!
export const DEFAULT_API_PUBLIC_URL = process.env.API_PUBLIC_URL!
export const EXERCISE_DB_API_URL = process.env.EXERCISE_DB_API_URL!
export const EXERCISE_DB_MEDIA_PROXY_URL = process.env.EXERCISE_DB_MEDIA_PROXY_URL!
export const EXERCISE_DB_QUERY = { limitParameter: 'limit', limit: '100', bodyParts: 'bodyParts' } as const
export const EXERCISE_DB_REQUEST_ATTEMPTS = 3
export const EXERCISE_DB_RETRY_DELAYS_MS = [500, 1500] as const
export const EXERCISE_DB_CACHE_PREFIX = 'exercisedb:v1:'
export const EXERCISE_DB_CACHE_SUFFIX = ':ru-v5-media'
export const EXERCISE_DB_TRANSLATION_SYSTEM_PROMPT = 'Ты переводчик фитнес-упражнений. Переводи названия и инструкции строго на современный русский язык (ru-RU), не на украинский и не на другой язык. Используй русскую фитнес-терминологию и русские формы слов. Например, пиши «Жим от груди в тренажёре», а не «Жим від грудей у тренажері». Названия переводи кратко и естественно. Инструкции переводи точно, сохраняя нумерацию, смысл и порядок шагов. Не добавляй советов или текста от себя. Верни только JSON по заданной структуре.'
export const EXERCISE_DB_TRANSLATION_REQUEST = 'Переведи элементы массива на русский язык (ru-RU). В каждом поле name и instructions должен быть русский текст; украинские слова и формы недопустимы. Сохрани количество элементов, порядок и структуру. Ответ строго в формате JSON: {"items":[{"name":"...","instructions":["..."]}]}'
export const EXERCISE_DB_LOG_MESSAGES = {
  requestFailed: '[exercises] ExerciseDB request failed; using local exercises',
  returnedStatus: (status: number) => `[exercises] ExerciseDB returned ${status}; using local exercises`,
} as const
export const GEMINI_API_URL = process.env.GEMINI_API_URL!
export const GEMINI_REQUEST_ATTEMPTS = 3
export const GEMINI_RETRY_DELAYS_MS = [500, 1500] as const
export const OAUTH_ENDPOINTS: Record<OAuthProvider, { authorize: string; token: string; profile: string }> = {
  google: { authorize: process.env.GOOGLE_OAUTH_AUTHORIZE_URL!, token: process.env.GOOGLE_OAUTH_TOKEN_URL!, profile: process.env.GOOGLE_OAUTH_PROFILE_URL! },
  yandex: { authorize: process.env.YANDEX_OAUTH_AUTHORIZE_URL!, token: process.env.YANDEX_OAUTH_TOKEN_URL!, profile: process.env.YANDEX_OAUTH_PROFILE_URL! },
  vk: { authorize: process.env.VK_OAUTH_AUTHORIZE_URL!, token: process.env.VK_OAUTH_TOKEN_URL!, profile: process.env.VK_OAUTH_PROFILE_URL! },
}
export const OAUTH_PROFILE_AUTH_SCHEMES: Record<Exclude<OAuthProvider, 'vk'>, string> = {
  google: process.env.GOOGLE_OAUTH_PROFILE_AUTH_SCHEME!,
  yandex: process.env.YANDEX_OAUTH_PROFILE_AUTH_SCHEME!,
}
export const GEMINI_MODEL = process.env.GEMINI_MODEL!
export const CLOUDRU_API_URL = process.env.CLOUDRU_API_URL ?? 'https://foundation-models.api.cloud.ru/v1'
export const CLOUDRU_API_KEY = process.env.CLOUDRU_API_KEY
export const CLOUDRU_GIGACHAT_MODEL = process.env.CLOUDRU_GIGACHAT_MODEL ?? 'GigaChat/GigaChat-4-708B-A41'
export const PASSWORD_RESET_TOKEN_TTL_MS = Number(process.env.PASSWORD_RESET_TOKEN_TTL_MS)
export const PASSWORD_HASH_ROUNDS = Number(process.env.PASSWORD_HASH_ROUNDS)
export const AUTH_TOKEN_TTL = {
  access: process.env.ACCESS_TOKEN_TTL ?? '2h',
  refresh: process.env.REFRESH_TOKEN_TTL ?? '30d',
  oauthState: process.env.OAUTH_STATE_TOKEN_TTL ?? '10m',
} as const
export const OAUTH_PROVIDER_CONFIG_KEYS: Record<OAuthProvider, { clientId: string; clientSecret: string }> = {
  google: { clientId: 'GOOGLE_CLIENT_ID', clientSecret: 'GOOGLE_CLIENT_SECRET' },
  yandex: { clientId: 'YANDEX_CLIENT_ID', clientSecret: 'YANDEX_CLIENT_SECRET' },
  vk: { clientId: 'VK_CLIENT_ID', clientSecret: 'VK_SERVICE_TOKEN' },
}
