import type { ProgressSummary } from '../../Types'
import type { ProgressPeriod } from '../../constants'
import { FRONT_TEXT } from '../../text.constants'

export interface WorkoutPeriodBucket {
  start: Date
  label: string
  items: ProgressSummary['workouts']
  minutes: number
  calories: number
}

export function createWorkoutPeriodBuckets(workouts: ProgressSummary['workouts'], period: ProgressPeriod, now = new Date()): WorkoutPeriodBucket[] {
  const count = period === 'day' ? 1 : period === 'week' ? 7 : period === 'month' ? 30 : period === 'halfYear' ? 6 : 12
  const periodStart = new Date(now)
  if (period === 'week' || period === 'month') periodStart.setDate(periodStart.getDate() - count + 1)
  else if (period === 'halfYear' || period === 'year') {
    periodStart.setDate(1)
    periodStart.setMonth(periodStart.getMonth() - count + 1)
  }
  periodStart.setHours(0, 0, 0, 0)

  return Array.from({ length: count }, (_, index) => {
    const start = new Date(periodStart)
    const end = new Date(periodStart)
    if (period === 'day') end.setHours(23, 59, 59, 999)
    else if (period === 'week' || period === 'month') {
      start.setDate(periodStart.getDate() + index)
      end.setTime(start.getTime())
      end.setHours(23, 59, 59, 999)
    } else {
      start.setMonth(periodStart.getMonth() + index)
      end.setMonth(start.getMonth() + 1, 0)
      end.setHours(23, 59, 59, 999)
    }
    const items = workouts.filter((workout) => {
      if (!workout.completedAt) return false
      const date = new Date(workout.completedAt)
      return date >= start && date <= end
    })
    const label = period === 'day' ? FRONT_TEXT.progressPeriodDay : start.toLocaleDateString('ru-RU', period === 'halfYear' || period === 'year' ? { month: 'short' } : { day: 'numeric' })
    return { start, label, items, minutes: items.reduce((sum, workout) => sum + Math.max(0, workout.duration || 0), 0), calories: items.reduce((sum, workout) => sum + Math.max(0, workout.calories || 0), 0) }
  })
}

export function createWorkoutDonutGradient(workouts: ProgressSummary['workouts']) {
  const total = Math.max(1, workouts.reduce((sum, workout) => sum + Math.max(0, workout.duration), 0))
  const colors = ['#3184ff', '#b6fa00', '#ff5b13', '#b34bff', '#ff4c78', '#21c7a8']
  let stop = 0
  return workouts.map((workout, index) => {
    const start = stop
    stop += Math.max(0, workout.duration) / total * 100
    return `${colors[index % colors.length]} ${start}% ${stop}%`
  }).join(', ')
}

export function estimateWorkoutCalories(durationMinutes: number, weightKg: number) {
  const safeWeight = weightKg > 0 ? weightKg : 70
  return Math.max(0, Math.round(5 * 3.5 * safeWeight / 200 * Math.max(0, durationMinutes)))
}

export function estimateWalkingCalories(steps: number, weightKg: number) {
  const safeWeight = weightKg > 0 ? weightKg : 70
  return Math.round(Math.max(0, steps) * safeWeight * 0.0005)
}

export function sumStepsInRange(history: Record<string, number>, start: Date, end: Date) {
  return Object.entries(history).reduce((sum, [key, count]) => {
    const [year, month, day] = key.split('-').map(Number)
    const date = new Date(year, month - 1, day)
    return date >= start && date <= end ? sum + count : sum
  }, 0)
}

export function sumWorkoutMinutes(workouts: ProgressSummary['workouts']) {
  return workouts.reduce((sum, workout) => sum + Math.max(0, workout.duration || 0), 0)
}

export function sumWorkoutCalories(workouts: ProgressSummary['workouts']) {
  return workouts.reduce((sum, workout) => sum + Math.max(0, workout.calories || 0), 0)
}

export function createWorkoutCaloriesDonutGradient(workouts: ProgressSummary['workouts']) {
  const total = Math.max(1, sumWorkoutCalories(workouts))
  const colors = ['#ff5b13', '#3184ff', '#b6fa00', '#b34bff', '#ff4c78', '#21c7a8']
  let stop = 0
  return workouts.map((workout, index) => {
    const start = stop
    stop += Math.max(0, workout.calories || 0) / total * 100
    return `${colors[index % colors.length]} ${start}% ${stop}%`
  }).join(', ')
}
