import AsyncStorage from '@react-native-async-storage/async-storage'
import { calculateDistance, type ActiveRun, type RoutePoint, type RunRoute } from './run-route-utils'

export const ACTIVE_RUN_KEY = 'profitness.run.active'
export const SAVED_RUNS_KEY = 'profitness.run.history'

export async function appendRunLocations(locations: { coords: { latitude: number; longitude: number; accuracy: number | null }; timestamp: number }[]) {
  const serialized = await AsyncStorage.getItem(ACTIVE_RUN_KEY)
  if (!serialized) return
  const active = JSON.parse(serialized) as ActiveRun
  const accepted = locations
    .filter((location) => location.coords.accuracy === null || location.coords.accuracy <= 50)
    .map((location): RoutePoint => ({
      latitude: location.coords.latitude,
      longitude: location.coords.longitude,
      timestamp: location.timestamp,
    }))
  if (!accepted.length) return
  const lastPoint = active.points[active.points.length - 1]
  const nextPoints = accepted.filter((point) => !lastPoint || point.timestamp > lastPoint.timestamp)
  if (!nextPoints.length) return
  active.points.push(...nextPoints)
  await AsyncStorage.setItem(ACTIVE_RUN_KEY, JSON.stringify(active))
}

export async function finishAndSaveRun() {
  const serialized = await AsyncStorage.getItem(ACTIVE_RUN_KEY)
  if (!serialized) return null
  const active = JSON.parse(serialized) as ActiveRun
  const route: RunRoute = {
    ...active,
    endedAt: Date.now(),
    distanceMeters: calculateDistance(active.points),
  }
  const historySerialized = await AsyncStorage.getItem(SAVED_RUNS_KEY)
  const history = historySerialized ? JSON.parse(historySerialized) as RunRoute[] : []
  await AsyncStorage.setItem(SAVED_RUNS_KEY, JSON.stringify([route, ...history].slice(0, 100)))
  await AsyncStorage.removeItem(ACTIVE_RUN_KEY)
  return route
}
