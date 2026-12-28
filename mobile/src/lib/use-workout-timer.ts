import { useCallback, useEffect, useMemo, useState } from 'react'
import { Platform } from 'react-native'
import AsyncStorage from '@react-native-async-storage/async-storage'
import * as Notifications from 'expo-notifications'
import { AndroidImportance, IosAuthorizationStatus, SchedulableTriggerInputTypes } from 'expo-notifications'
import { WORKOUT_TEXT } from '../text.constants'
import { APP_CONFIG } from '../constants'

type PersistedTimer = {
  remainingSeconds: number
  startedAt: number | null
  notificationId: string | null
}

const emptyTimer = (remainingSeconds: number): PersistedTimer => ({ remainingSeconds, startedAt: null, notificationId: null })

async function scheduleTimerNotification(seconds: number) {
  if (Platform.OS === 'web') return null
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('workout-timer', {
      name: WORKOUT_TEXT.timerNotificationChannel,
      importance: AndroidImportance.HIGH,
      vibrationPattern: [0, 250, 150, 250],
    })
  }
  const current = await Notifications.getPermissionsAsync()
  const granted = current.granted || current.ios?.status === IosAuthorizationStatus.PROVISIONAL
    ? current
    : await Notifications.requestPermissionsAsync({ ios: { allowAlert: true, allowBadge: false, allowSound: true } })
  if (!granted.granted && granted.ios?.status !== IosAuthorizationStatus.PROVISIONAL) return null
  return Notifications.scheduleNotificationAsync({
    content: {
      title: WORKOUT_TEXT.timerCompleteTitle,
      body: WORKOUT_TEXT.timerCompleteBody,
      sound: true,
      data: { type: 'workout-timer' },
    },
    trigger: {
      type: SchedulableTriggerInputTypes.DATE,
      date: new Date(Date.now() + Math.max(1, seconds) * 1000),
      channelId: Platform.OS === 'android' ? 'workout-timer' : undefined,
    },
  })
}

export function useWorkoutTimer(timerKey: string, initialSeconds: number) {
  const storageKey = `profitness.workout.timer.${timerKey}`
  const [timer, setTimer] = useState(() => emptyTimer(initialSeconds))
  const [now, setNow] = useState(0)
  const [loaded, setLoaded] = useState(false)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    let active = true
    AsyncStorage.getItem(storageKey).then((serialized) => {
      if (!active) return
      setNow(Date.now())
      if (serialized) {
        try {
          const saved = JSON.parse(serialized) as PersistedTimer
          const elapsed = saved.startedAt === null ? 0 : Math.floor((Date.now() - saved.startedAt) / 1000)
          const remainingSeconds = Math.max(0, saved.remainingSeconds - elapsed)
          if (remainingSeconds === 0 && saved.notificationId) void Notifications.cancelScheduledNotificationAsync(saved.notificationId).catch(() => undefined)
          setTimer(remainingSeconds === 0 ? emptyTimer(0) : { ...saved, remainingSeconds, startedAt: remainingSeconds ? saved.startedAt : null, notificationId: remainingSeconds ? saved.notificationId : null })
        } catch {
          setTimer(emptyTimer(initialSeconds))
        }
      } else {
        setTimer(emptyTimer(initialSeconds))
      }
      setLoaded(true)
    }).catch(() => {
      if (active) setLoaded(true)
    })
    return () => { active = false }
  }, [initialSeconds, storageKey])

  const seconds = useMemo(() => timer.startedAt !== null
    ? Math.max(0, timer.remainingSeconds - Math.floor(Math.max(0, now - timer.startedAt!) / 1000))
    : timer.remainingSeconds, [now, timer.remainingSeconds, timer.startedAt])
  const running = timer.startedAt !== null && seconds > 0

  useEffect(() => {
    if (!running) return
    const interval = setInterval(() => setNow(Date.now()), APP_CONFIG.workoutTimerIntervalMs)
    return () => clearInterval(interval)
  }, [running])

  const toggle = useCallback(async () => {
    if (!loaded || busy) return
    setBusy(true)
    try {
      if (timer.startedAt !== null && seconds > 0) {
        const remainingSeconds = seconds
        if (timer.notificationId) await Notifications.cancelScheduledNotificationAsync(timer.notificationId).catch(() => undefined)
        const paused = emptyTimer(remainingSeconds)
        setTimer(paused)
        setNow(Date.now())
        await AsyncStorage.setItem(storageKey, JSON.stringify(paused))
        return
      }
      if (timer.notificationId) await Notifications.cancelScheduledNotificationAsync(timer.notificationId).catch(() => undefined)
      const remainingSeconds = seconds > 0 ? seconds : initialSeconds
      const startedAt = Date.now()
      const notificationId = await scheduleTimerNotification(remainingSeconds).catch(() => null)
      const next = { remainingSeconds, startedAt, notificationId }
      setTimer(next)
      setNow(startedAt)
      await AsyncStorage.setItem(storageKey, JSON.stringify(next))
    } finally {
      setBusy(false)
    }
  }, [busy, initialSeconds, loaded, seconds, storageKey, timer])

  const stop = useCallback(async () => {
    if (timer.notificationId) await Notifications.cancelScheduledNotificationAsync(timer.notificationId).catch(() => undefined)
    const reset = emptyTimer(initialSeconds)
    setTimer(reset)
    setNow(Date.now())
    await AsyncStorage.removeItem(storageKey)
  }, [initialSeconds, storageKey, timer.notificationId])

  return { seconds, running, loaded, busy, toggle, stop }
}
