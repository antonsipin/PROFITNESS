import { Button } from '../../../components/ui/button/button'
import { Page } from '../../../components/ui/page/page'
import { useLocalSearchParams, router } from 'expo-router'
import { useEffect, useState } from 'react'
import { Alert, ImageBackground, Pressable, Text, View } from 'react-native'
import { Image } from 'expo-image'
import { useVideoPlayer, VideoView } from 'expo-video'
import { Lucide } from '@react-native-vector-icons/lucide'


import { request, resolveMediaUrl, type ExerciseVideo } from '../../../lib/api'
import { useAuthenticated } from '../../../lib/use-authenticated'
import { GUEST_ACCESS_TEXT, WORKOUT_TEXT } from '../../../text.constants'
import { FRONT_ERRORS } from '../../../errors'
import { formatWorkoutTimer, getAnimationSearchName, getCompletedWorkoutMinutes, getExerciseVideosForExercise, getWorkoutDurationSeconds } from '../../../lib/workout-utils'
import { APP_CONFIG } from '../../../constants'
import { useWorkoutTimer } from '../../../lib/use-workout-timer'
import { useRepCounter } from '../../../lib/use-rep-counter'
import { workoutStyles } from './index.styles'

export default function WorkoutScreen() {
  const { id = '', name = WORKOUT_TEXT.title, duration = '5', group = '', animationUrl = '', imageUrl = '', videoUrl = '' } = useLocalSearchParams<{ id?: string; name?: string; duration?: string; group?: string; animationUrl?: string; imageUrl?: string; videoUrl?: string }>()
  return <WorkoutSession key={`${id}:${duration}`} id={id} name={name} duration={duration} group={group} animationUrl={animationUrl} imageUrl={imageUrl} videoUrl={videoUrl} />
}

function WorkoutSession({ id, name, duration, group, animationUrl, imageUrl, videoUrl: initialVideoUrl }: { id: string; name: string; duration: string; group: string; animationUrl: string; imageUrl: string; videoUrl: string }) {
  const [failedMediaUrls, setFailedMediaUrls] = useState<string[]>([])
  const [alternativeAnimationUrl, setAlternativeAnimationUrl] = useState('')
  const [videoUrl, setVideoUrl] = useState(initialVideoUrl)
  const [videoFailed, setVideoFailed] = useState(false)
  const animationSource = resolveMediaUrl(animationUrl)
  const imageSource = resolveMediaUrl(imageUrl)
  const alternativeSource = resolveMediaUrl(alternativeAnimationUrl)
  const mediaFallbackUrl = [animationSource, imageSource, alternativeSource].find((url) => url && !failedMediaUrls.includes(url)) ?? ''
  const totalSeconds = getWorkoutDurationSeconds(duration)
  const timer = useWorkoutTimer(`${id}:${duration}`, totalSeconds)
  const seconds = timer.seconds
  const running = timer.running
  const repCounter = useRepCounter()
  const [saving, setSaving] = useState(false)
  const authenticated = useAuthenticated()
  useEffect(() => {
    if (initialVideoUrl || !name) return
    let active = true
    request<{ videos?: ExerciseVideo[] }>(`${APP_CONFIG.exerciseVideosPath}?exerciseName=${encodeURIComponent(name)}&exerciseId=${encodeURIComponent(id)}`)
      .then((result) => {
        const matchingVideos = getExerciseVideosForExercise(result.videos ?? [], id)
        const video = matchingVideos.find((item) => item.isMain) ?? matchingVideos[0]
        if (active && video?.url) setVideoUrl(video.url)
      })
      .catch(() => undefined)
    return () => { active = false }
  }, [id, initialVideoUrl, name])
  const elapsed = formatWorkoutTimer(seconds)
  async function finish() {
    await timer.stop()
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
    if (!animationSource || failedUrl !== animationSource || alternativeSource || !getAnimationSearchName(name)) return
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
    <ImageBackground source={APP_CONFIG.imageAsset} resizeMode="cover" imageStyle={workoutStyles.panelImage} style={workoutStyles.panel}>
      <View pointerEvents="none" style={workoutStyles.panelShade} />
      <View style={workoutStyles.header}>
        <Pressable accessibilityRole="button" accessibilityLabel={WORKOUT_TEXT.back} onPress={() => router.replace({ pathname: '/exercises', params: { group } })} style={workoutStyles.backButton}>
          <Lucide name="arrow-left" size={18} color="#111113" />
          <Text style={workoutStyles.backText}>{WORKOUT_TEXT.back}</Text>
        </Pressable>
        <View style={workoutStyles.headerTitle}>
        <Text style={workoutStyles.heading}>{WORKOUT_TEXT.title}</Text>
        <Text style={workoutStyles.subtitle}>{WORKOUT_TEXT.subtitle}</Text>
        </View>
      </View>
      {videoUrl && !videoFailed ? <WorkoutVideo key={videoUrl} url={videoUrl} onError={() => setVideoFailed(true)} /> : <Image key={mediaFallbackUrl || 'exercise-placeholder'} source={mediaSource} autoplay cachePolicy={mediaFallbackUrl === animationSource ? 'none' : 'disk'} recyclingKey={mediaFallbackUrl} contentFit="contain" onError={() => void handleMediaError()} style={workoutStyles.media} />}
      <View style={workoutStyles.details}>
        <Text style={workoutStyles.exerciseName}>{name}</Text>
        <View style={workoutStyles.repCounter}>
          <Text style={workoutStyles.repHeading}>{WORKOUT_TEXT.repCounterTitle}</Text>
          <Text accessibilityLiveRegion="polite" style={workoutStyles.repCount}>{repCounter.reps}</Text>
          <Text style={workoutStyles.repHint}>{WORKOUT_TEXT.repCounterHint}</Text>
          {!!repCounter.error && <Text style={workoutStyles.repError}>{repCounter.error === FRONT_ERRORS.repMotionPermission ? WORKOUT_TEXT.repMotionPermissionDenied : WORKOUT_TEXT.repCounterUnavailable}</Text>}
          <Pressable accessibilityRole="button" accessibilityState={{ selected: repCounter.counting, disabled: repCounter.checking }} disabled={repCounter.checking} onPress={() => repCounter.counting ? repCounter.stop() : void repCounter.start()} style={[workoutStyles.repButton, repCounter.counting && workoutStyles.repButtonActive]}>
            <Text style={workoutStyles.repButtonText}>{repCounter.checking ? WORKOUT_TEXT.saving : repCounter.counting ? WORKOUT_TEXT.repCounterStop : WORKOUT_TEXT.repCounterStart}</Text>
          </Pressable>
        </View>
        <View style={workoutStyles.timerContainer}>
          <Text style={workoutStyles.timer}>{elapsed}</Text>
        </View>
      </View>
      <View style={workoutStyles.actions}>
        <Button title={running ? WORKOUT_TEXT.pause : seconds > 0 && seconds < totalSeconds ? WORKOUT_TEXT.resume : WORKOUT_TEXT.start} disabled={!timer.loaded || timer.busy || saving} onPress={() => void timer.toggle()} />
        <View style={workoutStyles.actionGap} />
        <Button title={saving ? WORKOUT_TEXT.saving : authenticated ? WORKOUT_TEXT.finishAndSave : GUEST_ACCESS_TEXT.workoutFinish} secondary disabled={saving} onPress={() => void finish()} />
      </View>
    </ImageBackground>
  </View></Page>
}

function WorkoutVideo({ url, onError }: { url: string; onError: () => void }) {
  const player = useVideoPlayer(url, (instance) => {
    instance.loop = true
    instance.muted = true
    instance.play()
  })
  useEffect(() => {
    const subscription = player.addListener('statusChange', ({ status }) => {
      if (status === 'error') onError()
    })
    return () => subscription.remove()
  }, [onError, player])
  return <VideoView player={player} style={workoutStyles.media} contentFit="contain" nativeControls />
}
