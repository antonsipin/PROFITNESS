import { useEffect, useState } from 'react'
import { AppHeader } from '../../../components/AppHeader/AppHeader'
import { HeroStrip } from '../../../components/HeroStrip/HeroStrip'


import { Button } from '../../../components/Button/Button'

import { EmptyState } from '../../../components/EmptyState/EmptyState'
import { Spinner } from '../../../components/Spinner/Spinner'

import { FRONT_TEXT, PLAN_SECTION_HEADER_PATTERN } from '../../../text.constants'

import { FRONT_ERRORS } from '../../../errors'

import { useQueries, useQueryClient } from '@tanstack/react-query'

import { api, getExerciseMediaFallbackUrl, trainingApi } from '../../../api/client'

import { queryKeys, useCompleteCustomTraining, useCustomTrainings, useExerciseVideos, useExercises, useTrainingDay } from '../../../api/hooks'

import { HERO_IMAGE, LEVEL_CHOICES, LEVEL_DURATIONS, MUSCLE_GROUPS, MUSCLE_GROUP_NAMES, TRAINING_LEVELS } from '../../../constants'

import type { Group } from '../../../Types'

import type { CustomTraining, Exercise, ExerciseVideo, TrainingLevel } from '../../../Types'

import { Activity, ArrowLeft, Check, ChevronRight, Clock3, Dumbbell, Flame, Footprints, PencilLine, Pause, Play, Plus, Trophy } from 'lucide-react'

import './ExercisesScreen.module.scss'



export function ExercisesScreen({ group, level, onMenu, back, start, authenticated, userId }: { group: Group; level: TrainingLevel; onMenu: () => void; back: () => void; start: (exercise: Exercise) => void; authenticated: boolean; userId?: string }) {
  const { data: apiExercises = [], isLoading: baseIsLoading, isError: baseIsError } = useExercises(group)
  const isWholeBody = group === MUSCLE_GROUP_NAMES.wholeBody
  const otherGroups = MUSCLE_GROUPS.filter((item) => item.name !== MUSCLE_GROUP_NAMES.wholeBody)
  const groupExerciseQueries = useQueries({
    queries: otherGroups.map(({ name }) => ({
      queryKey: queryKeys.exercises(name),
      queryFn: () => trainingApi.listExercises(name),
      enabled: isWholeBody,
      // Exercise screens unmount while a workout is open. Refresh on return
      // instead of showing cached results from before the Russian-only fix.
      staleTime: 0,
      refetchOnMount: 'always',
    })),
  })
  const { data: trainingDay } = useTrainingDay(authenticated, userId)
  const durationMinutes = LEVEL_DURATIONS[level] / 60
  const calories = durationMinutes * 6
  const usesExerciseDb = group !== FRONT_TEXT.text165
  const hasAnyWholeBodyResults = apiExercises.length > 0 || groupExerciseQueries.some((query) => query.data !== undefined)
  const isLoading = isWholeBody
    ? !hasAnyWholeBodyResults && (baseIsLoading || groupExerciseQueries.some((query) => query.isLoading))
    : baseIsLoading
  const isError = isWholeBody
    ? baseIsError && groupExerciseQueries.every((query) => query.isError)
    : baseIsError
  const allExercises = isWholeBody ? [...apiExercises, ...groupExerciseQueries.flatMap((query) => query.data ?? [])] : apiExercises
  const displayedExercises = isWholeBody
    ? [...new Map(allExercises.map((item) => [item.name.trim().toLocaleLowerCase(), item])).values()]
    : usesExerciseDb ? apiExercises : []
  const totalDurationMinutes = displayedExercises.length * durationMinutes
  const totalCalories = displayedExercises.length * calories
  return <><AppHeader title={group.toUpperCase()} onMenu={onMenu} onBack={back} /><HeroStrip eyebrow={FRONT_TEXT.text166} title={FRONT_TEXT.text167} /><main className="page-content exercise-program">
    <section className="program-summary" style={{ backgroundImage: `linear-gradient(180deg, transparent, rgba(0,0,0,.92)), url(${HERO_IMAGE})` }}><span>{FRONT_TEXT.text046}</span><h2>{group}{trainingDay ? FRONT_TEXT.trainingDay(trainingDay.day) : ''}</h2><div><b><Clock3 /> {totalDurationMinutes} мин.</b><b><Flame /> {totalCalories} ккал</b></div><small>{isLoading ? FRONT_TEXT.text168 : FRONT_TEXT.exerciseCount(displayedExercises.length)}</small></section>
      <div className="exercise-list">{isLoading ? <p className="intro exercise-loading"><Spinner />{usesExerciseDb ? FRONT_TEXT.text168 : FRONT_TEXT.text169}</p> : isError ? <p className="intro">{FRONT_ERRORS.exerciseList}</p> : displayedExercises.length ? displayedExercises.map((item, i) => { const mediaUrl = item.animationUrl || item.image; return <button className={i === 0 ? 'current' : ''} key={item.id} onClick={() => start(item)}><div className="exercise-thumb"><img src={mediaUrl || HERO_IMAGE} alt="" loading="lazy" onError={(event) => { const fallback = getExerciseMediaFallbackUrl(mediaUrl); if (fallback && event.currentTarget.src !== fallback) event.currentTarget.src = fallback }} /><span>{String(i + 1).padStart(2, '0')}</span><Play /></div><div><strong>{item.name}</strong><span><Clock3 /> {durationMinutes} {FRONT_TEXT.text050}{' '}{calories} {FRONT_TEXT.text051}</span></div><ChevronRight /></button> }) : <p className="intro">{usesExerciseDb ? FRONT_TEXT.text170 : FRONT_TEXT.text171}</p>}</div>
  </main></>
}
