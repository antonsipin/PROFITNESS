export type PlanContentLine = { text: string; isHeading: boolean; isExercise: boolean }

export function getPlanContentLines(content: string): PlanContentLine[] {
  return content.split(/\r?\n/).flatMap((rawLine) => {
    const trimmed = rawLine.trim()
    if (!trimmed) return []
    const isHeading = /^\*\*.+\*\*$/.test(trimmed)
    const isExercise = /^(?:[•▪*-]|\d+[.)])\s*/.test(trimmed)
    const text = trimmed.replace(/\*\*/g, '').replace(/__/g, '').replace(/^(?:[•▪*-]|\d+[.)])\s*/, '').trim()
    return [{ text, isHeading, isExercise }]
  })
}

export function estimatePlanDuration(content: string) {
  return Math.max(5, getPlanExerciseNames(content).length * 5)
}

export function getPlanExerciseNames(content: string) {
  return getPlanContentLines(content).filter((line) => line.isExercise).map((line) => {
    const separator = line.text.search(/\s(?:—|–|-|:|,)\s|\s+\d+\s*(?:×|x)\s*\d+/i)
    return (separator > 0 ? line.text.slice(0, separator) : line.text).trim()
  }).filter(Boolean)
}

export function formatPlanDate(value: string) {
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? '' : date.toLocaleDateString('ru-RU')
}
