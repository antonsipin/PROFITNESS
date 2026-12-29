export type ChatAgentMode = 'exercise' | 'planner' | 'progress' | 'guide'

export type RetrievedExercise = {
  name: string
  muscleGroup: string
  duration: number
  calories: number
}

export type ChatSuggestion = {
  mode: ChatAgentMode
  label: string
  prompt: string
}

const STOP_WORDS = new Set(['что', 'как', 'для', 'мне', 'мой', 'моя', 'мои', 'под', 'про', 'это', 'есть', 'или', 'без', 'при', 'расскажи', 'покажи', 'сделай', 'хочу', 'нужно'])

export function rankExercises(query: string, exercises: RetrievedExercise[], limit = 8) {
  const terms = query.toLocaleLowerCase('ru-RU').match(/[а-яёa-z0-9]+/gi)?.filter((term) => term.length > 2 && !STOP_WORDS.has(term.toLocaleLowerCase('ru-RU'))) ?? []
  const scored = exercises.map((exercise) => {
    const searchable = `${exercise.name} ${exercise.muscleGroup}`.toLocaleLowerCase('ru-RU')
    const score = terms.reduce((total, term) => total + (searchable.includes(term.toLocaleLowerCase('ru-RU')) ? (exercise.name.toLocaleLowerCase('ru-RU').includes(term.toLocaleLowerCase('ru-RU')) ? 3 : 1) : 0), 0)
    return { exercise, score }
  })
  const matching = scored.filter(({ score }) => score > 0).sort((a, b) => b.score - a.score)
  const selected = (matching.length ? matching : scored).slice(0, limit)
  return selected.map(({ exercise }) => exercise)
}

const APP_KNOWLEDGE = [
  { keywords: ['тренировка', 'упражнение', 'каталог'], content: 'В разделе «Тренировки» можно выбрать упражнение из каталога, открыть карточку с медиа и запустить таймер. В разделе «Создать тренировку» доступны каталог, ручной план и генерация плана через AI-помощника.' },
  { keywords: ['прогресс', 'вес', 'статистика'], content: 'Раздел «Прогресс» показывает завершённые тренировки и записи веса. Записывайте тренировки и вес регулярно, чтобы видеть динамику; AI-планировщик может учитывать эти данные.' },
  { keywords: ['маршрут', 'бег', 'геолокация'], content: 'Раздел «Маршруты пробежек» записывает пробежку с помощью геолокации, в том числе при заблокированном экране после выдачи нужных разрешений.' },
  { keywords: ['напоминание', 'уведомление'], content: 'В меню «Напоминания о тренировках» можно выбрать дни и время повторяющихся локальных уведомлений. Разрешение на уведомления запрашивается при включении.' },
  { keywords: ['профиль', 'уровень', 'аккаунт'], content: 'В профиле можно управлять данными аккаунта и уровнем подготовки. AI-тренер может учитывать уровень, но цель тренировок приложение отдельно не хранит — её нужно сообщить в чате.' },
  { keywords: ['чат', 'тренер', 'планировщик', 'ai'], content: 'В чате доступны помощники: подбор упражнений, план тренировок, анализ прогресса и справка по приложению. Чтобы план был точнее, укажите цель, дни в неделю, доступное оборудование и ограничения.' },
  { keywords: ['подписка', 'premium', 'оплата'], content: 'В разделе PRO FITNESS+ можно посмотреть доступные варианты подписки и перейти к оформлению. Цена и доступность зависят от настроек сервиса оплаты.' },
]

export function retrieveAppKnowledge(query: string, limit = 3) {
  const terms: string[] = query.toLocaleLowerCase('ru-RU').match(/[а-яёa-z0-9]+/gi) ?? []
  const ranked = APP_KNOWLEDGE.map((chunk) => ({
    chunk,
    score: chunk.keywords.reduce((score, keyword) => score + (terms.some((term) => keyword.includes(term) || term.includes(keyword)) ? 1 : 0), 0),
  })).filter(({ score }) => score > 0).sort((a, b) => b.score - a.score)
  return (ranked.length ? ranked.slice(0, limit) : APP_KNOWLEDGE.slice(0, limit).map((chunk) => ({ chunk, score: 0 }))).map(({ chunk }) => chunk.content)
}

export function getProgressSuggestions(input: { totalWorkouts: number; recentWeekWorkouts: number; recentMonthWorkouts: number; hasWeightEntries: boolean }): ChatSuggestion[] {
  const suggestions: ChatSuggestion[] = []
  if (input.totalWorkouts === 0) {
    suggestions.push({ mode: 'planner', label: 'Составить план', prompt: 'Хочу начать тренироваться. Сначала спроси меня о цели, днях в неделю и доступном оборудовании, а затем предложи составить план.' })
  } else if (input.recentWeekWorkouts === 0) {
    suggestions.push({ mode: 'planner', label: 'Вернуться к тренировкам', prompt: 'Помоги спланировать реалистичную неделю тренировок с учётом моей истории. Сначала уточни мою цель и доступное время.' })
  } else {
    suggestions.push({ mode: 'planner', label: 'План на неделю', prompt: 'Составь план тренировок на ближайшую неделю с учётом моей истории. Если не знаешь мою цель, сначала спроси её.' })
  }
  suggestions.push({ mode: 'progress', label: 'Мой прогресс', prompt: 'Проанализируй мои тренировки и записи веса за последнее время. Покажи только подтверждённые данными тенденции.' })
  if (!input.hasWeightEntries && input.totalWorkouts > 0) {
    suggestions.push({ mode: 'guide', label: 'Как записывать прогресс', prompt: 'Расскажи, где в приложении посмотреть прогресс и как регулярно фиксировать тренировки и вес.' })
  } else if (input.recentMonthWorkouts >= 3) {
    suggestions.push({ mode: 'exercise', label: 'Подобрать упражнения', prompt: 'Подбери упражнения, которые разнообразят мои тренировки. Сначала уточни цель, оборудование и ограничения, если их нет в контексте.' })
  } else {
    suggestions.push({ mode: 'guide', label: 'Функции приложения', prompt: 'Расскажи, какие функции PRO FITNESS помогут мне организовать тренировки и отслеживать прогресс.' })
  }
  return suggestions
}
