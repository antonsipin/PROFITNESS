import { useCallback, useEffect, useRef, useState } from 'react'

const STORAGE_KEY = 'profitness-pedometer-v1'
type StepHistory = Record<string, number>
type SensorLike = {
  x: number | null; y: number | null; z: number | null
  addEventListener: (name: 'reading' | 'error', callback: () => void) => void
  start: () => void; stop: () => void
}

const dateKey = (date = new Date()) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
const readHistory = (): StepHistory => {
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}') as StepHistory } catch { return {} }
}

export function usePedometer() {
  const [history, setHistory] = useState<StepHistory>(readHistory)
  const [tracking, setTracking] = useState(false)
  const [available, setAvailable] = useState(true)
  const sensorRef = useRef<SensorLike | null>(null)
  const baseline = useRef(9.8)
  const lastStepAt = useRef(0)
  const steps = history[dateKey()] ?? 0

  const recordMotion = useCallback((x: number | null, y: number | null, z: number | null) => {
    if (x === null || y === null || z === null) return
    const magnitude = Math.sqrt(x * x + y * y + z * z)
    baseline.current += (magnitude - baseline.current) * 0.08
    if (Math.abs(magnitude - baseline.current) < 1.05 || Date.now() - lastStepAt.current < 360) return
    lastStepAt.current = Date.now()
    setHistory((current) => {
      const key = dateKey()
      const next = { ...current, [key]: (current[key] ?? 0) + 1 }
      try { localStorage.setItem(STORAGE_KEY, JSON.stringify(next)) } catch { /* Storage may be unavailable in private mode. */ }
      return next
    })
  }, [])

  const start = useCallback(async () => {
    if (tracking) return
    const sensorWindow = globalThis as unknown as {
      Accelerometer?: new (options: { frequency: number }) => SensorLike
      DeviceMotionEvent?: { requestPermission?: () => Promise<'granted' | 'denied'> }
    }
    try {
      if (sensorWindow.Accelerometer) {
        const sensor = new sensorWindow.Accelerometer({ frequency: 30 })
        sensor.addEventListener('reading', () => recordMotion(sensor.x, sensor.y, sensor.z))
        sensor.addEventListener('error', () => { setAvailable(false); setTracking(false) })
        sensor.start()
        sensorRef.current = sensor
        setTracking(true)
        return
      }
      if (!('DeviceMotionEvent' in window)) throw new Error('Motion sensors are not available')
      if (sensorWindow.DeviceMotionEvent?.requestPermission && await sensorWindow.DeviceMotionEvent.requestPermission() !== 'granted') throw new Error('Motion permission denied')
      const onMotion = (event: DeviceMotionEvent) => {
        const value = event.acceleration ?? event.accelerationIncludingGravity
        if (value) recordMotion(value.x, value.y, value.z)
      }
      window.addEventListener('devicemotion', onMotion)
      sensorRef.current = { x: null, y: null, z: null, addEventListener: () => undefined, start: () => undefined, stop: () => window.removeEventListener('devicemotion', onMotion) }
      setTracking(true)
    } catch {
      setAvailable(false)
      setTracking(false)
    }
  }, [recordMotion, tracking])

  const stop = useCallback(() => {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(history)) } catch { /* Storage may be unavailable in private mode. */ }
    sensorRef.current?.stop()
    sensorRef.current = null
    setTracking(false)
  }, [history])

  useEffect(() => () => sensorRef.current?.stop(), [])
  useEffect(() => {
    const rollover = window.setInterval(() => setHistory((current) => ({ ...current })), 60_000)
    return () => window.clearInterval(rollover)
  }, [])

  return { steps, history, tracking, available, start, stop }
}
