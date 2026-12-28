import { useCallback, useEffect, useRef, useState } from 'react'
import { Accelerometer, Pedometer } from 'expo-sensors'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { enableHealthBackgroundSync, HEALTH_STEPS_STORAGE_KEY } from './health-background'
import { readHealthSteps } from './health-data'

export type StepSource = 'healthkit' | 'health-connect' | 'native-counter' | 'expo-pedometer' | 'estimated-accelerometer'

export function usePedometer() {
  const [tracking, setTracking] = useState(false)
  const [steps, setSteps] = useState(0)
  const [source, setSource] = useState<StepSource | null>(null)
  const [permissionGranted, setPermissionGranted] = useState(false)
  const [checking, setChecking] = useState(false)
  const [attempted, setAttempted] = useState(false)
  const stepsAtStart = useRef(0)

  useEffect(() => {
    AsyncStorage.getItem(HEALTH_STEPS_STORAGE_KEY).then((serialized) => {
      if (!serialized) return
      try {
        const saved = JSON.parse(serialized) as { steps: number; date: string }
        if (saved.date === new Date().toDateString()) setSteps(saved.steps)
      } catch { /* Ignore invalid cached health data. */ }
    }).catch(() => undefined)
  }, [])

  const startSensorFallback = useCallback(async () => {
    const nativeCounterAvailable = await Pedometer.isAvailableAsync().catch(() => false)
    const permission = await Pedometer.requestPermissionsAsync().catch(() => null)
    if (permission?.granted && nativeCounterAvailable) {
      stepsAtStart.current = steps
      setSource('native-counter')
      setPermissionGranted(true)
      setTracking(true)
      return true
    }

    try {
      if (permission?.granted) {
        stepsAtStart.current = steps
        setSource('expo-pedometer')
        setPermissionGranted(true)
        setTracking(true)
        return true
      }
    } catch {
      // Accelerometer fallback below is intentionally best-effort.
    }

    const accelerometerAvailable = await Accelerometer.isAvailableAsync().catch(() => false)
    if (!accelerometerAvailable) return false
    const motionPermission = await Accelerometer.requestPermissionsAsync().catch(() => null)
    if (motionPermission && !motionPermission.granted) return false
    stepsAtStart.current = steps
    setSource('estimated-accelerometer')
    setPermissionGranted(true)
    setTracking(true)
    return true
  }, [steps])

  const start = useCallback(async () => {
    if (checking || tracking) return false
    setAttempted(true)
    setChecking(true)
    try {
      try {
        const healthSteps = await readHealthSteps(true)
        if (healthSteps) {
          setSteps(healthSteps.steps)
          setSource(healthSteps.source)
          setPermissionGranted(true)
          setTracking(true)
          enableHealthBackgroundSync().catch(() => undefined)
          return true
        }
      } catch {
        // HealthKit / Health Connect may be absent, unsupported, or denied.
      }
      return await startSensorFallback()
    } finally {
      setChecking(false)
    }
  }, [checking, startSensorFallback, tracking])

  const stop = useCallback(() => setTracking(false), [])

  useEffect(() => {
    if (!tracking || !source) return
    let active = true
    let healthRefresh: ReturnType<typeof setInterval> | undefined

    if (source === 'healthkit' || source === 'health-connect') {
      const refresh = () => {
        readHealthSteps().then((result) => {
          if (active && result) setSteps(result.steps)
        }).catch(() => {
          if (!active) return
          setSource(null)
          startSensorFallback().catch(() => setTracking(false))
        })
      }
      AsyncStorage.getItem(HEALTH_STEPS_STORAGE_KEY).then((serialized) => {
        if (!active || !serialized) return
        try {
          const saved = JSON.parse(serialized) as { steps: number; date: string }
          if (saved.date === new Date().toDateString()) setSteps((current) => Math.max(current, saved.steps))
        } catch { /* Ignore invalid cached health data. */ }
      }).catch(() => undefined)
      healthRefresh = setInterval(refresh, 30_000)
      return () => { active = false; if (healthRefresh) clearInterval(healthRefresh) }
    }

    if (source === 'native-counter' || source === 'expo-pedometer') {
      try {
        const subscription = Pedometer.watchStepCount((result) => {
          if (active) setSteps(stepsAtStart.current + result.steps)
        })
        return () => { active = false; subscription.remove() }
      } catch {
        queueMicrotask(() => { if (active) setSource('estimated-accelerometer') })
        return () => { active = false }
      }
    }

    Accelerometer.setUpdateInterval(100)
    let baseline = 1
    let lastStepAt = 0
    const subscription = Accelerometer.addListener(({ x, y, z }) => {
      const magnitude = Math.sqrt(x * x + y * y + z * z)
      const delta = magnitude - baseline
      baseline += (magnitude - baseline) * 0.08
      const now = Date.now()
      if (delta > 0.16 && now - lastStepAt > 350) {
        lastStepAt = now
        setSteps((current) => current + 1)
      }
    })
    return () => { active = false; subscription.remove() }
  }, [source, startSensorFallback, tracking])

  return { steps, source, tracking, permissionGranted, checking, attempted, start, stop }
}
