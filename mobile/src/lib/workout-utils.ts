import type { ExerciseVideo } from './api'

export function getWorkoutDurationSeconds(durationMinutes: string) {
  return Math.max(60, Number(durationMinutes) * 60)
}

export function formatWorkoutTimer(seconds: number) {
  return `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`
}

export function getCompletedWorkoutMinutes(totalSeconds: number, secondsLeft: number) {
  return Math.max(1, Math.ceil((totalSeconds - secondsLeft) / 60))
}

export function getProgressBarHeight(weight: number, maxWeight: number) {
  return Math.max(8, Math.min(65, weight / (maxWeight || 1) * 65))
}

export function getMaximumWeight(weights: number[]) {
  return Math.max(...weights)
}

export function decrementTimer(seconds: number) {
  return Math.max(0, seconds - 1)
}

export function getInitialsFromName(name: string) {
  return name.trim().split(/\s+/).filter(Boolean).slice(0, 2).map((word) => word[0]).join('').toUpperCase()
}

export function getLastPathSegment(uri: string) {
  return uri.split('/').pop()
}

export function splitFullName(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  return { firstName: parts[0] ?? '', lastName: parts.slice(1).join(' ') }
}

export function decrementReactionCount(count: number) {
  return Math.max(0, count - 1)
}

export function makeGuestId(prefix: string) {
  return `${prefix}-${Math.random().toString(36).slice(2)}`
}

export function findExerciseByName<T extends { name: string }>(items: T[], name: string) {
  const normalizedName = name.trim().toLocaleLowerCase()
  return items.find((item) => item.name.trim().toLocaleLowerCase() === normalizedName)
}

export function getAnimationSearchName(name: string) {
  return name.split('\n')[0].trim().slice(0, 160)
}

export function getExerciseVideosForExercise(videos: ExerciseVideo[], exerciseId: string) {
  const wgerId = /^wger-(\d+)$/.exec(exerciseId)?.[1]
  if (!wgerId) return videos

  return videos.filter((video) => {
    try {
      const segments = new URL(video.exerciseUrl).pathname.split('/').filter(Boolean)
      return segments[0] === 'exercise' && segments[1] === wgerId
    } catch {
      return false
    }
  })
}

export function getProfileInitials(name: string) {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]).join('').toUpperCase()
}

export function roundMeasurement(value: number) {
  return Math.round(value * 10) / 10
}

export function getLatestWeight(entries: { weight: number; recordedAt: string }[] | undefined, currentWeight?: number, profileWeight?: number) {
  const latestEntry = entries?.reduce<{ weight: number; recordedAt: string } | undefined>((latest, entry) => {
    if (!latest || new Date(entry.recordedAt).getTime() > new Date(latest.recordedAt).getTime()) return entry
    return latest
  }, undefined)
  return latestEntry?.weight || currentWeight || profileWeight
}

