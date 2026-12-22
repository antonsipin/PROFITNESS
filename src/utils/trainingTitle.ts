const TRAINING_PREFIX = /^(?:тренировка|план)\s*[:—-]\s*/i

export function trainingTitleFromDescription(description: string): string | undefined {
  const firstLine = description
    .split(/\r?\n/)
    .map((line) => line.replace(/\*\*/g, '').replace(/__/g, '').trim())
    .find(Boolean)
  if (!firstLine) return undefined

  const titleText = firstLine
    .replace(TRAINING_PREFIX, '')
    .split(/[([]/)[0]
    .replace(/[.,:;!?—–-]+$/g, '')
    .trim()
  const words = titleText.split(/\s+/).filter(Boolean)
  if (!words.length) return undefined
  return words.slice(0, Math.min(3, words.length)).join(' ')
}
