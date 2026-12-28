import { useCallback, useEffect, useRef, useState } from 'react'
import { Accelerometer, Gyroscope } from 'expo-sensors'
import { getRepMotionIntensity, shouldCountMotionCycle, type MotionVector } from './motion-utils'
import { FRONT_ERRORS } from '../errors'

type SignalState = { filtered: number; cycleStartedAt: number; lastRepAt: number }
type SensorSample = MotionVector & { timestamp: number }

export function useRepCounter() {
  const [reps, setReps] = useState(0)
  const [counting, setCounting] = useState(false)
  const [checking, setChecking] = useState(false)
  const [error, setError] = useState('')
  const acceleration = useRef<SensorSample>({ x: 0, y: 0, z: 1, timestamp: 0 })
  const rotation = useRef<SensorSample>({ x: 0, y: 0, z: 0, timestamp: 0 })
  const signal = useRef<SignalState>({ filtered: 0, cycleStartedAt: 0, lastRepAt: 0 })
  const subscriptions = useRef<{ acceleration: ReturnType<typeof Accelerometer.addListener> | null; rotation: ReturnType<typeof Gyroscope.addListener> | null }>({ acceleration: null, rotation: null })

  const stop = useCallback(() => {
    subscriptions.current.acceleration?.remove()
    subscriptions.current.rotation?.remove()
    subscriptions.current = { acceleration: null, rotation: null }
    setCounting(false)
  }, [])

  const start = useCallback(async () => {
    if (counting || checking) return
    setChecking(true)
    setError('')
    try {
      const [accelerometerAvailable, gyroscopeAvailable] = await Promise.all([
        Accelerometer.isAvailableAsync().catch(() => false),
        Gyroscope.isAvailableAsync().catch(() => false),
      ])
      if (!accelerometerAvailable || !gyroscopeAvailable) {
        setError(FRONT_ERRORS.repSensorsUnavailable)
        return
      }
      const [accelerationPermission, rotationPermission] = await Promise.all([
        Accelerometer.requestPermissionsAsync().catch(() => null),
        Gyroscope.requestPermissionsAsync().catch(() => null),
      ])
      if ((accelerationPermission && !accelerationPermission.granted) || (rotationPermission && !rotationPermission.granted)) {
        setError(FRONT_ERRORS.repMotionPermission)
        return
      }

      acceleration.current = { x: 0, y: 0, z: 1, timestamp: Date.now() }
      rotation.current = { x: 0, y: 0, z: 0, timestamp: Date.now() }
      signal.current = { filtered: 0, cycleStartedAt: 0, lastRepAt: 0 }
      setReps(0)
      const processSample = () => {
        const now = Date.now()
        if (now - acceleration.current.timestamp > 300 || now - rotation.current.timestamp > 300) return
        const intensity = getRepMotionIntensity(acceleration.current, rotation.current)
        const state = signal.current
        state.filtered += (intensity - state.filtered) * 0.35
        if (state.filtered >= 0.15) {
          if (state.cycleStartedAt === 0) state.cycleStartedAt = now
          return
        }
        if (state.filtered <= 0.065 && state.cycleStartedAt !== 0) {
          if (shouldCountMotionCycle(state.cycleStartedAt, now, state.lastRepAt)) {
            state.lastRepAt = now
            setReps((current) => current + 1)
          }
          state.cycleStartedAt = 0
        }
      }
      Accelerometer.setUpdateInterval(100)
      Gyroscope.setUpdateInterval(100)
      subscriptions.current.acceleration = Accelerometer.addListener((sample) => {
        acceleration.current = { ...sample, timestamp: Date.now() }
        processSample()
      })
      subscriptions.current.rotation = Gyroscope.addListener((sample) => {
        rotation.current = { ...sample, timestamp: Date.now() }
        processSample()
      })
      setCounting(true)
    } catch {
      setError(FRONT_ERRORS.repSensorsUnavailable)
    } finally {
      setChecking(false)
    }
  }, [checking, counting])

  useEffect(() => () => {
    subscriptions.current.acceleration?.remove()
    subscriptions.current.rotation?.remove()
  }, [])

  return { reps, counting, checking, error, start, stop }
}
