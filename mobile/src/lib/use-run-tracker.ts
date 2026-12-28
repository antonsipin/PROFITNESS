import { useCallback, useEffect, useRef, useState } from 'react'
import { Platform } from 'react-native'
import * as Location from 'expo-location'
import { RUN_LOCATION_TASK, startRunLocationUpdates } from './run-location-task'
import { ACTIVE_RUN_KEY, appendRunLocations, finishAndSaveRun, SAVED_RUNS_KEY } from './run-route-storage'
import { calculateDistance, type ActiveRun, type RunRoute } from './run-route-utils'

export function useRunTracker() {
  const [activeRun, setActiveRun] = useState<ActiveRun | null>(null)
  const [history, setHistory] = useState<RunRoute[]>([])
  const [now, setNow] = useState(0)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const foregroundSubscription = useRef<Location.LocationSubscription | null>(null)
  const isRunning = activeRun !== null

  const refresh = useCallback(async () => {
    const [activeSerialized, historySerialized] = await Promise.all([
      import('@react-native-async-storage/async-storage').then(({ default: storage }) => storage.getItem(ACTIVE_RUN_KEY)),
      import('@react-native-async-storage/async-storage').then(({ default: storage }) => storage.getItem(SAVED_RUNS_KEY)),
    ])
    setActiveRun(activeSerialized ? JSON.parse(activeSerialized) as ActiveRun : null)
    setHistory(historySerialized ? JSON.parse(historySerialized) as RunRoute[] : [])
  }, [])

  useEffect(() => {
    void Promise.resolve().then(refresh).catch(() => undefined)
  }, [refresh])

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(timer)
  }, [])

  useEffect(() => {
    if (!isRunning) return
    const timer = setInterval(() => refresh().catch(() => undefined), 1000)
    return () => clearInterval(timer)
  }, [isRunning, refresh])

  const start = useCallback(async () => {
    if (busy || activeRun) return
    setBusy(true)
    setError('')
    try {
      const foreground = await Location.requestForegroundPermissionsAsync()
      if (foreground.status !== 'granted') {
        setError('permission')
        return
      }
      let backgroundGranted = false
      if (Platform.OS !== 'web') {
        const background = await Location.requestBackgroundPermissionsAsync().catch(() => null)
        backgroundGranted = background?.status === 'granted'
      }
      const nextRun: ActiveRun = { id: String(Date.now()), startedAt: Date.now(), points: [] }
      const storage = (await import('@react-native-async-storage/async-storage')).default
      await storage.setItem(ACTIVE_RUN_KEY, JSON.stringify(nextRun))
      try {
        if (Platform.OS !== 'web' && backgroundGranted) {
          if (!await Location.hasStartedLocationUpdatesAsync(RUN_LOCATION_TASK)) await startRunLocationUpdates()
        } else {
          foregroundSubscription.current = await Location.watchPositionAsync({
            accuracy: Location.Accuracy.BestForNavigation,
            distanceInterval: 3,
            timeInterval: 1000,
          }, (location) => { void appendRunLocations([location]) })
        }
        setActiveRun(nextRun)
      } catch {
        await storage.removeItem(ACTIVE_RUN_KEY)
        setError('unavailable')
      }
    } catch {
      setError('unavailable')
    } finally {
      setBusy(false)
    }
  }, [activeRun, busy])

  const stop = useCallback(async () => {
    setBusy(true)
    try {
      if (await Location.hasStartedLocationUpdatesAsync(RUN_LOCATION_TASK).catch(() => false)) {
        await Location.stopLocationUpdatesAsync(RUN_LOCATION_TASK)
      }
      foregroundSubscription.current?.remove()
      foregroundSubscription.current = null
      await finishAndSaveRun()
      await refresh()
    } finally {
      setBusy(false)
    }
  }, [refresh])

  return {
    activeRun,
    history,
    now,
    busy,
    error,
    distance: activeRun ? calculateDistance(activeRun.points) : 0,
    duration: activeRun ? Math.max(0, now - activeRun.startedAt) : 0,
    start,
    stop,
  }
}
