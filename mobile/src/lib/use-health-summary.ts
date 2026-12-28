import { useCallback, useEffect, useState } from 'react'
import { readHealthSummary, type HealthSummary } from './health-data'

const EMPTY_SUMMARY: HealthSummary = { heartRate: null, sleepMinutes: null, workouts: 0, source: null }

export function useHealthSummary() {
  const [summary, setSummary] = useState(EMPTY_SUMMARY)
  const [loading, setLoading] = useState(false)
  const [connected, setConnected] = useState(false)

  const refresh = useCallback(async (requestPermissions = false) => {
    setLoading(true)
    try {
      const next = await readHealthSummary(requestPermissions)
      setSummary(next)
      setConnected(next.source !== null)
      return next.source !== null
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    let active = true
    readHealthSummary(false).then((next) => {
      if (!active) return
      setSummary(next)
      setConnected(next.source !== null)
    }).catch(() => undefined)
    return () => { active = false }
  }, [])
  return { summary, loading, connected, connect: () => refresh(true), refresh: () => refresh(false) }
}
