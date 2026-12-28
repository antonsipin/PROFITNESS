import { useEffect, useState } from 'react'
import { Pressable, ScrollView, Text, View } from 'react-native'
import { Page } from '../../../components/ui/page/page'
import { TRAINING_REMINDER_WEEKDAYS } from '../../../constants'
import { FRONT_ERRORS } from '../../../errors'
import { adjustReminderTime, DEFAULT_REMINDER_SETTINGS, getTrainingReminderSettings, saveTrainingReminderSettings, toggleReminderWeekday, type TrainingReminderSettings } from '../../../lib/training-reminders'
import { TRAINING_REMINDER_TEXT } from '../../../text.constants'
import { reminderStyles as styles } from './index.styles'

export default function TrainingRemindersScreen() {
  const [settings, setSettings] = useState<TrainingReminderSettings>(DEFAULT_REMINDER_SETTINGS)
  const [saving, setSaving] = useState(false)
  const [feedback, setFeedback] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    void Promise.resolve().then(getTrainingReminderSettings).then(setSettings).catch(() => undefined)
  }, [])

  const save = async (enabled: boolean) => {
    setSaving(true)
    setError('')
    setFeedback('')
    try {
      const next = await saveTrainingReminderSettings({
        enabled,
        hour: settings.hour,
        minute: settings.minute,
        weekdays: settings.weekdays,
      })
      setSettings(next)
      setFeedback(enabled ? TRAINING_REMINDER_TEXT.enabled : TRAINING_REMINDER_TEXT.disabled)
    } catch (saveError) {
      const code = saveError instanceof Error ? saveError.message : ''
      setError(code === FRONT_ERRORS.trainingReminderPermissionDenied
        ? TRAINING_REMINDER_TEXT.permissionDenied
        : code === FRONT_ERRORS.trainingReminderNoDays
          ? TRAINING_REMINDER_TEXT.chooseDay
          : TRAINING_REMINDER_TEXT.scheduleError)
    } finally {
      setSaving(false)
    }
  }

  const changeTime = (delta: number) => setSettings((current) => ({ ...current, ...adjustReminderTime(current.hour, current.minute, delta) }))

  return <Page><ScrollView contentContainerStyle={styles.scroll}>
    <View style={styles.content}>
      <Text style={styles.title}>{TRAINING_REMINDER_TEXT.title}</Text>
      <Text style={styles.description}>{TRAINING_REMINDER_TEXT.description}</Text>
      <View style={styles.card}>
        <Text style={styles.heading}>{TRAINING_REMINDER_TEXT.time}</Text>
        <View style={styles.timeRow}>
          <Pressable accessibilityRole="button" accessibilityLabel={TRAINING_REMINDER_TEXT.time} onPress={() => changeTime(-15)} style={styles.timeButton}><Text style={styles.timeButtonText}>−</Text></Pressable>
          <Text style={styles.timeValue}>{String(settings.hour).padStart(2, '0')}:{String(settings.minute).padStart(2, '0')}</Text>
          <Pressable accessibilityRole="button" accessibilityLabel={TRAINING_REMINDER_TEXT.time} onPress={() => changeTime(15)} style={styles.timeButton}><Text style={styles.timeButtonText}>+</Text></Pressable>
        </View>
        <Text style={styles.heading}>{TRAINING_REMINDER_TEXT.days}</Text>
        <View style={styles.dayRow}>{TRAINING_REMINDER_WEEKDAYS.map((weekday, index) => {
          const selected = settings.weekdays.includes(weekday)
          return <Pressable key={weekday} accessibilityRole="button" accessibilityState={{ selected }} onPress={() => setSettings((current) => ({ ...current, weekdays: toggleReminderWeekday(current.weekdays, weekday) }))} style={[styles.dayButton, selected && styles.dayButtonActive]}>
            <Text style={[styles.dayText, selected && styles.dayTextActive]}>{TRAINING_REMINDER_TEXT.dayNames[index]}</Text>
          </Pressable>
        })}</View>
        <Text style={styles.note}>{settings.enabled ? TRAINING_REMINDER_TEXT.enabled : TRAINING_REMINDER_TEXT.description}</Text>
        {!!feedback && <Text style={styles.feedback}>{feedback}</Text>}
        {!!error && <Text style={styles.error}>{error}</Text>}
        <Pressable accessibilityRole="button" disabled={saving} onPress={() => void save(true)} style={styles.primaryButton}>
          <Text style={styles.buttonText}>{saving ? TRAINING_REMINDER_TEXT.save : settings.enabled ? TRAINING_REMINDER_TEXT.save : TRAINING_REMINDER_TEXT.enable}</Text>
        </Pressable>
        {settings.enabled && <Pressable accessibilityRole="button" disabled={saving} onPress={() => void save(false)} style={styles.secondaryButton}>
          <Text style={styles.buttonText}>{TRAINING_REMINDER_TEXT.disable}</Text>
        </Pressable>}
      </View>
    </View>
  </ScrollView></Page>
}
