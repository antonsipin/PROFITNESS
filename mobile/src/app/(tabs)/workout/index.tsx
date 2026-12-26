import { Button } from '../../../components/ui/button/button'
import { Page } from '../../../components/ui/page/page'
import { useLocalSearchParams, router } from 'expo-router'
import { useEffect, useState } from 'react'
import { Alert, Text, View, ScrollView } from 'react-native'
import { Image } from 'expo-image'


import { request, resolveMediaUrl } from '../../../lib/api'
import { useAuthenticated } from '../../../lib/use-authenticated'
import { GUEST_ACCESS_TEXT, WORKOUT_TEXT } from '../../../text.constants'
import { FRONT_ERRORS } from '../../../errors'
import { decrementTimer, formatWorkoutTimer, getAnimationSearchName, getCompletedWorkoutMinutes, getWorkoutDurationSeconds } from '../../../lib/workout-utils'
import { APP_CONFIG } from '../../../constants'
import { workoutStyles } from './index.styles'

export default function WorkoutScreen() {
  const { id = '', name = WORKOUT_TEXT.title, duration = '5', animationUrl = '', imageUrl = '' } = useLocalSearchParams<{ id?: string; name?: string; duration?: string; animationUrl?: string; imageUrl?: string }>()
  const [failedMediaUrls, setFailedMediaUrls] = useState<string[]>([])
  const [alternativeAnimationUrl, setAlternativeAnimationUrl] = useState('')
  const animationSource = resolveMediaUrl(animationUrl)
  const imageSource = resolveMediaUrl(imageUrl)
  const alternativeSource = resolveMediaUrl(alternativeAnimationUrl)
  const mediaFallbackUrl = [animationSource, alternativeSource, imageSource].find((url) => url && !failedMediaUrls.includes(url)) ?? ''
  const totalSeconds = getWorkoutDurationSeconds(duration)
  const [seconds, setSeconds] = useState(totalSeconds)
  const [running, setRunning] = useState(false)
  const [saving, setSaving] = useState(false)
  const authenticated = useAuthenticated()
  useEffect(() => { if (!running) return; const timer = setInterval(() => setSeconds(decrementTimer), APP_CONFIG.workoutTimerIntervalMs); return () => clearInterval(timer) }, [running])
  const elapsed = formatWorkoutTimer(seconds)
  async function finish() {
    setRunning(false)
    if (!authenticated) {
      Alert.alert(WORKOUT_TEXT.completedTitle, GUEST_ACCESS_TEXT.workoutNotSaved, [
        { text: GUEST_ACCESS_TEXT.action, onPress: () => router.push('/(tabs)/login') },
        { text: WORKOUT_TEXT.close },
      ])
      return
    }
    setSaving(true)
    try {
      await request('/trainings/complete', { method: 'POST', body: JSON.stringify({ exerciseId: id, duration: getCompletedWorkoutMinutes(totalSeconds, seconds), title: name }) })
      Alert.alert(WORKOUT_TEXT.completedTitle, WORKOUT_TEXT.saved, [{ text: WORKOUT_TEXT.done, onPress: () => router.replace('/(tabs)/training') }])
    } catch (error) {
      Alert.alert(WORKOUT_TEXT.saveErrorTitle, error instanceof Error ? error.message : FRONT_ERRORS.authCheck)
    } finally {
      setSaving(false)
    }
  }
  async function handleMediaError() {
    if (!mediaFallbackUrl || failedMediaUrls.includes(mediaFallbackUrl)) return
    const failedUrl = mediaFallbackUrl
    setFailedMediaUrls((current) => [...current, failedUrl])
    if (failedUrl !== animationSource || alternativeSource || !getAnimationSearchName(name)) return
    try {
      const result = await request<{ url?: string }>(APP_CONFIG.exerciseAnimationFallbackPath, {
        method: 'POST',
        body: JSON.stringify({ exerciseName: getAnimationSearchName(name), failedUrl }),
      })
      if (result.url) setAlternativeAnimationUrl(result.url)
    } catch {
      // The image fallback remains available when the animation lookup fails.
    }
  }
  const mediaSource = mediaFallbackUrl ? { uri: mediaFallbackUrl } : APP_CONFIG.imageAsset
  return <Page><View style={workoutStyles.screen}>
    <View style={workoutStyles.panel}>
      <View style={workoutStyles.header}>
        <Text style={workoutStyles.heading}>{WORKOUT_TEXT.title}</Text>
        <Text style={workoutStyles.subtitle}>{WORKOUT_TEXT.subtitle}</Text>
      </View>
      <Image source={mediaSource} autoplay contentFit="contain" onError={() => void handleMediaError()} style={workoutStyles.media} />
      <ScrollView style={workoutStyles.details} contentContainerStyle={workoutStyles.detailsContent}>
        <Text style={workoutStyles.exerciseName}>{name}</Text>
      </ScrollView>
      <Text style={workoutStyles.timer}>{elapsed}</Text>
      <View style={workoutStyles.actions}>
        <Button title={running ? WORKOUT_TEXT.pause : seconds < totalSeconds ? WORKOUT_TEXT.resume : WORKOUT_TEXT.start} onPress={() => setRunning((value) => !value)} />
        <View style={workoutStyles.actionGap} />
        <Button title={saving ? WORKOUT_TEXT.saving : authenticated ? WORKOUT_TEXT.finishAndSave : GUEST_ACCESS_TEXT.workoutFinish} secondary disabled={saving} onPress={() => void finish()} />
      </View>
    </View>
  </View></Page>
}
