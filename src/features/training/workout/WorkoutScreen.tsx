import { useEffect, useRef, useState } from 'react'


import { Button } from '../../../components/Button/Button'

import { EmptyState } from '../../../components/EmptyState/EmptyState'

import { FRONT_TEXT, PLAN_SECTION_HEADER_PATTERN } from '../../../text.constants'

import { FRONT_ERRORS } from '../../../errors'

import { useQueryClient } from '@tanstack/react-query'

import { api, getExerciseMediaFallbackUrl, trainingApi } from '../../../api/client'

import { useCompleteCustomTraining, useCustomTrainings, useExerciseVideos, useExercises, useTrainingDay } from '../../../api/hooks'

import { ACTIVE_WORKOUT_STORAGE_KEY, APPROVED_EXERCISE_NAMES, HERO_IMAGE, LEVEL_CHOICES, LEVEL_DURATIONS, MUSCLE_GROUPS, TRAINING_LEVELS } from '../../../constants'

import type { Group } from '../../../Types'

import type { CustomTraining, Exercise, ExerciseVideo, TrainingLevel } from '../../../Types'

import { Activity, ArrowLeft, Check, ChevronRight, Clock3, Dumbbell, Flame, Footprints, PencilLine, Pause, Play, Plus, Trophy } from 'lucide-react'

import './WorkoutScreen.module.scss'



export function WorkoutScreen({ exercise, level, back, authenticated, onLogin }: { exercise: Exercise; level: TrainingLevel; back: () => void; authenticated: boolean; onLogin: () => void }) {
  const queryClient = useQueryClient()
  const duration = LEVEL_DURATIONS[level]
  const [seconds, setSeconds] = useState(duration)
  const [running, setRunning] = useState(false)
  const [completion, setCompletion] = useState('')
  const [videoStarted, setVideoStarted] = useState(false)
  const [activeVideo, setActiveVideo] = useState<ExerciseVideo | null>(null)
  const sessionStartedAt = useRef<number | null>(null)
  const exerciseCatalog = useExercises()
  const catalogExercise = exerciseCatalog.data?.find((item) => item.name.trim().toLocaleLowerCase() === exercise.name.trim().toLocaleLowerCase())
  const exerciseAnimation = exercise.animationUrl ?? catalogExercise?.animationUrl
  const exerciseAnimationSource = getExerciseMediaFallbackUrl(exerciseAnimation) ?? exerciseAnimation
  const exerciseImageFallbacks = [...new Set([exercise.image, exerciseAnimation, HERO_IMAGE].filter((url): url is string => Boolean(url && url !== exerciseAnimationSource)))]
  const videos = useExerciseVideos(exercise.videoAvailable === false || exerciseAnimation ? '' : exercise.name)

  useEffect(() => {
    setVideoStarted(false)
    setActiveVideo(null)
    setSeconds(duration)
    setRunning(false)
    setCompletion('')
  }, [exercise.id, exercise.name, duration])
  useEffect(() => {
    if (seconds <= 0) {
      localStorage.removeItem(ACTIVE_WORKOUT_STORAGE_KEY)
      return
    }
    sessionStartedAt.current ??= Date.now() - Math.max(0, duration - seconds) * 1000
    localStorage.setItem(ACTIVE_WORKOUT_STORAGE_KEY, JSON.stringify({ id: exercise.id, title: exercise.name, startedAt: sessionStartedAt.current, elapsedSeconds: Math.max(0, duration - seconds), running, updatedAt: Date.now() }))
  }, [duration, exercise.id, exercise.name, running, seconds])
  useEffect(() => {
    if (exercise.videoAvailable === false || exerciseAnimation) return
    const result = videos.data
    if (!result) return
    setActiveVideo(result.matched ? result.videos[0] ?? null : null)
    setVideoStarted(false)
  }, [videos.data, exercise.videoAvailable, exerciseAnimation])
  useEffect(() => {
    if (!running) return
    if (seconds <= 0) {
      setRunning(false)
      return
    }
    const id = window.setTimeout(() => setSeconds((s) => Math.max(0, s - 1)), 1000)
    return () => window.clearTimeout(id)
  }, [running, seconds])
  const handleExerciseAnimationError = async (event: React.SyntheticEvent<HTMLImageElement>) => {
    const image = event.currentTarget
    image.closest('.exercisedb-demo')?.classList.add('is-fallback')
    if (image.dataset.gigachatTried !== 'true') {
      image.dataset.gigachatTried = 'true'
      try {
        const result = await trainingApi.findAnimationFallback(exercise.name, image.currentSrc || image.src)
        if (result.url) {
          image.src = result.url
          void queryClient.invalidateQueries({ queryKey: ['exercises'] })
          return
        }
      } catch { /* Continue with the per-exercise image and final visual fallback. */ }
    }
    const nextFallback = Number(image.dataset.fallbackIndex ?? 0)
    if (nextFallback < exerciseImageFallbacks.length) {
      image.dataset.fallbackIndex = String(nextFallback + 1)
      image.src = exerciseImageFallbacks[nextFallback]
    } else {
      image.onerror = null
      image.alt = FRONT_TEXT.exerciseAnimationAlt(exercise.name)
    }
  }
  useEffect(() => {
    if (seconds !== 0 || !authenticated) return
    trainingApi.complete(exercise.id, duration / 60, exercise.name).then(() => {
      setCompletion(FRONT_TEXT.text172)
      void queryClient.invalidateQueries({ queryKey: ['progress'] })
    }).catch((error) => setCompletion(error instanceof Error ? error.message : FRONT_ERRORS.saveWorkout))
  }, [seconds, authenticated, exercise.id, exercise.name, duration, queryClient])
  return <div className="workout-screen">
    <button className="workout-back" onClick={back}><ArrowLeft /></button>
    <section className="reference-card">
      <header><h1>{exercise.videoAvailable === false ? FRONT_TEXT.text135 : FRONT_TEXT.text173}</h1>{exercise.videoAvailable === false && <p>{FRONT_TEXT.text052}</p>}</header>
      <div className="phone-workout">
         {exerciseAnimation && <div className="exercisedb-demo"><img src={exerciseAnimationSource} alt={FRONT_TEXT.exerciseAnimationAlt(exercise.name)} onError={handleExerciseAnimationError} /><small>{FRONT_TEXT.text053}</small></div>}
        {exercise.videoAvailable !== false && (activeVideo && videoStarted
          ? <div className="wger-player">{activeVideo.provider === 'youtube'
            ? <iframe key={activeVideo.url} className="wger-video" src={`${activeVideo.url}?autoplay=1&controls=1`} title={FRONT_TEXT.exerciseVideoTitle(activeVideo.exerciseName)} allow="autoplay; encrypted-media; picture-in-picture; web-share" allowFullScreen />
            : <video key={activeVideo.url} className="wger-video" src={activeVideo.url} controls autoPlay playsInline preload="metadata" aria-label={FRONT_TEXT.exerciseVideoTitle(activeVideo.exerciseName)} />}</div>
          : <div className="workout-video" style={{ backgroundImage: `linear-gradient(180deg, rgba(0,0,0,.05), rgba(0,0,0,.28)), url(${HERO_IMAGE})` }}><button className="play-big" disabled={!activeVideo || videos.isLoading} onClick={() => setVideoStarted(true)} aria-label={FRONT_TEXT.text174}><Play /></button><span className="motion-badge"><Activity /></span></div>)}
        {exercise.videoAvailable !== false && activeVideo && <div className="wger-attribution"><strong>{exercise.name}</strong><small>{FRONT_TEXT.text054}{' '}{activeVideo.author} · <a href={activeVideo.licenseUrl} target="_blank" rel="noreferrer">{activeVideo.licenseName}</a></small><a href={activeVideo.exerciseUrl} target="_blank" rel="noreferrer">{FRONT_TEXT.text055}</a></div>}
        {exercise.videoAvailable !== false && videos.isError && <p className="api-error">{FRONT_ERRORS.exerciseVideo}</p>}
         {exercise.videoAvailable !== false && videos.data?.matched && videos.data.videos.length > 1 && <div className="wger-video-list matched-videos">{videos.data.videos.map((item, index) => <button key={item.id} className={activeVideo?.id === item.id ? 'selected' : ''} onClick={() => { setActiveVideo(item); setVideoStarted(false) }}><Play size={14} /><span>{FRONT_TEXT.text057}{' '}{index + 1}</span><small>{item.duration ? FRONT_TEXT.videoDuration(Math.round(item.duration)) : FRONT_TEXT.text057}</small></button>)}</div>}
          <main className={`timer-area${exercise.instructions?.length ? ' has-instructions' : ''}`}><h2>{exercise.name}</h2>{exercise.instructions?.length ? <ol className="exercise-instructions">{exercise.instructions.slice(0, 5).map((instruction, index) => <li key={`${index}-${instruction}`}>{instruction}</li>)}</ol> : null}<strong className="digital-time">{String(Math.floor(seconds / 60)).padStart(2, '0')}:{String(seconds % 60).padStart(2, '0')}</strong>
          <Button onClick={() => { if (running) { setRunning(false); return } if (seconds === 0) { setSeconds(duration); setCompletion(''); sessionStartedAt.current = Date.now() } else sessionStartedAt.current ??= Date.now() - Math.max(0, duration - seconds) * 1000; setRunning(true) }}>{running ? FRONT_TEXT.text175 : seconds === 0 ? FRONT_TEXT.text176 : FRONT_TEXT.text039} {seconds === 0 ? <Check /> : running ? <Pause /> : <Play />}</Button>
          {completion && <p className={completion.includes(FRONT_TEXT.text177) ? 'api-success' : 'api-error'}>{completion}</p>}
          {seconds === 0 && !authenticated && <button className="auth-inline" onClick={onLogin}>{FRONT_TEXT.text059}</button>}
          <div className="coach-tip"><div className="avatar small">{FRONT_TEXT.text004}</div><p><b>{seconds === 0 ? FRONT_TEXT.text178 : FRONT_TEXT.text179}</b>{running ? FRONT_TEXT.text180 : FRONT_TEXT.text181}</p></div>
        </main>
      </div>
    </section>
  </div>
}
