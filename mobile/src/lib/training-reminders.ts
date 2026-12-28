import { Platform } from 'react-native'
import AsyncStorage from '@react-native-async-storage/async-storage'
import * as Notifications from 'expo-notifications'
import { AndroidImportance, IosAuthorizationStatus, SchedulableTriggerInputTypes } from 'expo-notifications'
import { TRAINING_REMINDER_TEXT } from '../text.constants'
import { FRONT_ERRORS } from '../errors'

export type TrainingReminderSettings = {
  enabled: boolean
  hour: number
  minute: number
  weekdays: number[]
  notificationIds: string[]
}

const STORAGE_KEY = 'profitness.training-reminder.v1'
export const DEFAULT_REMINDER_SETTINGS: TrainingReminderSettings = {
  enabled: false,
  hour: 18,
  minute: 0,
  weekdays: [2, 4, 6],
  notificationIds: [],
}

export function adjustReminderTime(hour: number, minute: number, delta: number) {
  const minutesInDay = 24 * 60
  const normalized = (hour * 60 + minute + delta + minutesInDay) % minutesInDay
  return { hour: Math.floor(normalized / 60), minute: normalized % 60 }
}

export function toggleReminderWeekday(weekdays: number[], weekday: number) {
  return weekdays.includes(weekday)
    ? weekdays.filter((value) => value !== weekday)
    : [...weekdays, weekday].sort((first, second) => first - second)
}

export async function getTrainingReminderSettings() {
  const serialized = await AsyncStorage.getItem(STORAGE_KEY)
  if (!serialized) return DEFAULT_REMINDER_SETTINGS
  try {
    const saved = JSON.parse(serialized) as Partial<TrainingReminderSettings>
    return { ...DEFAULT_REMINDER_SETTINGS, ...saved }
  } catch {
    return DEFAULT_REMINDER_SETTINGS
  }
}

async function hasNotificationPermission() {
  const permissions = await Notifications.getPermissionsAsync()
  if (permissions.granted || permissions.ios?.status === IosAuthorizationStatus.PROVISIONAL) return true
  const requested = await Notifications.requestPermissionsAsync({
    ios: { allowAlert: true, allowBadge: false, allowSound: true },
  })
  return requested.granted || requested.ios?.status === IosAuthorizationStatus.PROVISIONAL
}

export async function saveTrainingReminderSettings(settings: Omit<TrainingReminderSettings, 'notificationIds'>) {
  const previous = await getTrainingReminderSettings()
  if (!settings.enabled) {
    await Promise.all(previous.notificationIds.map((id) => Notifications.cancelScheduledNotificationAsync(id)))
    const next = { ...settings, notificationIds: [] }
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(next))
    return next
  }
  if (settings.weekdays.length === 0) throw new Error(FRONT_ERRORS.trainingReminderNoDays)
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('training-reminders', {
      name: TRAINING_REMINDER_TEXT.channelName,
      importance: AndroidImportance.HIGH,
      vibrationPattern: [0, 250, 150, 250],
      lightColor: '#e51b23',
    })
  }
  if (!await hasNotificationPermission()) throw new Error(FRONT_ERRORS.trainingReminderPermissionDenied)

  await Promise.all(previous.notificationIds.map((id) => Notifications.cancelScheduledNotificationAsync(id)))
  const notificationIds: string[] = []
  try {
    for (const weekday of settings.weekdays) {
      const id = await Notifications.scheduleNotificationAsync({
        content: {
          title: TRAINING_REMINDER_TEXT.notificationTitle,
          body: TRAINING_REMINDER_TEXT.notificationBody,
          data: { route: '/training' },
          sound: true,
        },
        trigger: {
          type: SchedulableTriggerInputTypes.WEEKLY,
          weekday,
          hour: settings.hour,
          minute: settings.minute,
          channelId: Platform.OS === 'android' ? 'training-reminders' : undefined,
        },
      })
      notificationIds.push(id)
    }
  } catch (error) {
    await Promise.all(notificationIds.map((id) => Notifications.cancelScheduledNotificationAsync(id)))
    throw new Error(FRONT_ERRORS.trainingReminderScheduleFailed, { cause: error })
  }
  const next = { ...settings, enabled: true, notificationIds }
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(next))
  return next
}
