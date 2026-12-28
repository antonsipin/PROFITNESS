export type ProgressPeriod = 'day' | 'week' | 'month' | 'halfYear' | 'year'
export type ProgressWorkout = { id: string; title: string; duration: number; calories?: number; completedAt: string | null }
export type WeightRecord = { id: string; weight: number; recordedAt: string }

export type ProgressBucket = {
  key: string
  label: string
  start: Date
  workouts: ProgressWorkout[]
  minutes: number
  calories: number
  weight: number | null
}

export function createProgressBuckets(workouts: ProgressWorkout[], weights: WeightRecord[], period: ProgressPeriod, dayLabel: string, now = new Date()): ProgressBucket[] {
  const count = period === 'day' ? 1 : period === 'week' ? 7 : period === 'month' ? 30 : period === 'halfYear' ? 6 : 12
  const startOfPeriod = new Date(now)
  if (period === 'week' || period === 'month') startOfPeriod.setDate(startOfPeriod.getDate() - count + 1)
  else if (period === 'halfYear' || period === 'year') {
    startOfPeriod.setDate(1)
    startOfPeriod.setMonth(startOfPeriod.getMonth() - count + 1)
  }
  startOfPeriod.setHours(0, 0, 0, 0)

  return Array.from({ length: count }, (_, index) => {
    const start = new Date(startOfPeriod)
    const end = new Date(startOfPeriod)
    if (period === 'day') end.setHours(23, 59, 59, 999)
    else if (period === 'week' || period === 'month') {
      start.setDate(startOfPeriod.getDate() + index)
      end.setTime(start.getTime())
      end.setHours(23, 59, 59, 999)
    } else {
      start.setMonth(startOfPeriod.getMonth() + index)
      end.setMonth(start.getMonth() + 1, 0)
      end.setHours(23, 59, 59, 999)
    }
    const bucketWorkouts = workouts.filter((workout) => {
      if (!workout.completedAt) return false
      const completedAt = new Date(workout.completedAt)
      return completedAt >= start && completedAt <= end
    })
    const bucketWeights = weights.filter((entry) => {
      const recordedAt = new Date(entry.recordedAt)
      return recordedAt >= start && recordedAt <= end
    }).sort((first, second) => new Date(first.recordedAt).getTime() - new Date(second.recordedAt).getTime())
    const label = period === 'day'
      ? dayLabel
      : start.toLocaleDateString('ru-RU', period === 'halfYear' || period === 'year' ? { month: 'short' } : { day: 'numeric' })
    return {
      key: start.toISOString(), label, start, workouts: bucketWorkouts,
      minutes: bucketWorkouts.reduce((sum, workout) => sum + Math.max(0, workout.duration || 0), 0),
      calories: bucketWorkouts.reduce((sum, workout) => sum + estimateWorkoutCalories(workout.duration), 0),
      weight: bucketWeights.at(-1)?.weight ?? null,
    }
  })
}

export function estimateWorkoutCalories(durationMinutes: number, weightKg = 70) {
  const safeWeight = weightKg > 0 ? weightKg : 70
  return Math.max(0, Math.round(5 * 3.5 * safeWeight / 200 * Math.max(0, durationMinutes)))
}

export function estimateWalkingCalories(steps: number, weightKg = 70) {
  const safeWeight = weightKg > 0 ? weightKg : 70
  return Math.round(Math.max(0, steps) * safeWeight * 0.0005)
}

export function getChartBarHeight(value: number, maximum: number, maxHeight = 92) {
  if (value <= 0) return 0
  return Math.max(3, value / Math.max(1, maximum) * maxHeight)
}

export function getStepGoalProgress(steps: number, goal: number) {
  return Math.min(100, Math.max(0, steps / Math.max(1, goal) * 100))
}
