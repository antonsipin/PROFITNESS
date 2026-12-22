import { useEffect, useState } from 'react'
import { AppHeader } from '../../../components/AppHeader/AppHeader'
import { HeroStrip } from '../../../components/HeroStrip/HeroStrip'
import { RestrictedOverlay } from '../../../components/RestrictedOverlay/RestrictedOverlay'


import { Button } from '../../../components/Button/Button'

import { EmptyState } from '../../../components/EmptyState/EmptyState'

import { FRONT_TEXT, PLAN_SECTION_HEADER_PATTERN } from '../../../text.constants'

import { FRONT_ERRORS } from '../../../errors'

import { useQueryClient } from '@tanstack/react-query'

import { api, getExerciseMediaFallbackUrl, trainingApi } from '../../../api/client'

import { useCompleteCustomTraining, useCustomTrainings, useExerciseVideos, useExercises, useTrainingDay } from '../../../api/hooks'

import { APPROVED_EXERCISE_NAMES, HERO_IMAGE, LEVEL_CHOICES, LEVEL_DURATIONS, MUSCLE_GROUPS, TRAINING_CARD_IMAGE, TRAINING_LEVELS } from '../../../constants'

import type { Group } from '../../../Types'

import type { CustomTraining, Exercise, ExerciseVideo, TrainingLevel } from '../../../Types'

import { Activity, ArrowLeft, Check, ChevronRight, Clock3, Dumbbell, Flame, Footprints, PencilLine, Pause, Play, Plus, Trophy } from 'lucide-react'

import './TrainingScreen.module.scss'



export function planExerciseNames(content: string, title: string) {
  const found = content.split(/\r?\n/).flatMap((rawLine) => {
    const line = rawLine.trim()
    if (!line || PLAN_SECTION_HEADER_PATTERN.test(line)) return []
    const isListItem = /^(?:[•*▪-]|\d+[.)])\s*/.test(line)
    const clean = line.replace(/^(?:[•*▪-]|\d+[.)])\s*/, '').trim()
    const separator = clean.search(/\s(?:—|–|-|:|,)\s|\s+\d+\s*(?:×|x)\s*\d+/i)
    if (!isListItem && separator < 0) return []
    const exerciseName = (separator > 0 ? clean.slice(0, separator) : clean).trim()
    return exerciseName ? [exerciseName] : []
  })
  const unique = [...new Set(found.map((name) => name.replace(/\s+/g, ' '))) ]
  return unique.length ? unique : [title]
}

export function MyTrainingsSection({ authenticated, onLogin, onCreate, onBack, onEdit, onStartExercise }: { authenticated: boolean; onLogin: () => void; onCreate: () => void; onBack: () => void; onEdit: (training: CustomTraining) => void; onStartExercise: (exercise: Exercise) => void }) {
  const { data: trainings = [], isLoading, isError } = useCustomTrainings(authenticated)
  const exerciseCatalog = useExercises()
  const completeTraining = useCompleteCustomTraining()
  const [opened, setOpened] = useState<CustomTraining | null>(null)
  const [checkedExercises, setCheckedExercises] = useState<Record<string, boolean>>({})
  const [notice, setNotice] = useState<{ text: string; error: boolean } | null>(null)
  const finish = async (training: CustomTraining) => {
    const duration = Math.max(5, planExerciseNames(training.content, training.title).length * 5)
    try {
      await completeTraining.mutateAsync({ id: training.id, duration })
      setNotice({ text: FRONT_TEXT.completedTraining(training.title), error: false })
    } catch (finishError) {
      setNotice({ text: finishError instanceof Error ? finishError.message : FRONT_ERRORS.completeTraining, error: true })
    }
  }
  return <>
    <button className="my-training-back" onClick={opened ? () => setOpened(null) : onBack}><ArrowLeft size={16} /> {opened ? FRONT_TEXT.text158 : FRONT_TEXT.text159}</button>
    {notice && <p className={notice.error ? 'api-error' : 'api-success'}>{notice.text}</p>}
    {!authenticated ? <EmptyState icon={<Dumbbell />} action={<Button onClick={onLogin}>{FRONT_TEXT.text033}{' '}<ChevronRight /></Button>}>{FRONT_TEXT.text032}</EmptyState>
      : isLoading ? <p className="intro">{FRONT_TEXT.text034}</p>
      : isError ? <EmptyState icon={<Dumbbell />}>{FRONT_TEXT.text035}</EmptyState>
      : !trainings.length ? <EmptyState icon={<Dumbbell />}>{FRONT_TEXT.text037}</EmptyState>
      : opened ? <section className="my-training-detail"><h2>{opened.title}</h2><div className="my-training-content">{(opened.content || FRONT_TEXT.text160).split(/\r?\n/).filter((line) => line.trim()).map((rawLine, index) => {
        const trimmed = rawLine.trim()
        const isHeading = /^\*\*.+\*\*$/.test(trimmed)
        const isExercise = /^(?:[•▪-]|\d+[.)])\s*/.test(trimmed)
        const cleanLine = trimmed.replace(/\*\*/g, '').replace(/__/g, '').replace(/^(?:[•▪-]|\d+[.)])\s*/, '').trim()
        const checkboxKey = `${opened.id}:${index}`
        return <div key={`plan-line-${index}`} className={`plan-line ${isHeading ? 'plan-heading' : ''} ${isExercise ? 'plan-exercise' : ''}`}>{isExercise && <input className="plan-exercise-checkbox" type="checkbox" checked={Boolean(checkedExercises[checkboxKey])} aria-label={cleanLine} onChange={(event) => setCheckedExercises((current) => ({ ...current, [checkboxKey]: event.target.checked }))} />}<span className={isExercise && checkedExercises[checkboxKey] ? 'completed' : ''}>{cleanLine}</span></div>
      })}</div><h3>{FRONT_TEXT.text038}</h3><div className="my-training-exercises">{planExerciseNames(opened.content, opened.title).map((name, index) => {
        const exercise = exerciseCatalog.data?.find((item) => item.name.trim().toLocaleLowerCase() === name.trim().toLocaleLowerCase())
        const fallback: Exercise = { id: `custom-${opened.id}-${index}`, name, muscleGroup: opened.title, duration: 5, calories: 35, videoAvailable: false }
        const mediaUrl = exercise?.animationUrl || exercise?.image
        return <button key={`${opened.id}-${index}`} onClick={() => onStartExercise(exercise ?? fallback)}><span className="my-exercise-index">{String(index + 1).padStart(2, '0')}</span>{mediaUrl ? <img className="my-exercise-image" src={mediaUrl} alt="" loading="lazy" onError={(event) => { const fallbackUrl = getExerciseMediaFallbackUrl(mediaUrl); if (fallbackUrl && event.currentTarget.src !== fallbackUrl) event.currentTarget.src = fallbackUrl }} /> : <Dumbbell />}<strong>{name}</strong><span className="my-exercise-start">{FRONT_TEXT.text039}{' '}<Play size={14} /></span></button>
      })}</div></section>
      : <div className="my-training-list">{trainings.map((training) => <article className="my-training-card" key={training.id}><div className="my-training-card-head"><div><Dumbbell /><strong>{training.title}</strong></div><small>{new Date(training.createdAt).toLocaleDateString('ru-RU')}</small></div><p>{training.content || FRONT_TEXT.text161}</p><div className="my-training-actions"><button onClick={() => setOpened(training)}><Play size={14} /> {FRONT_TEXT.text040}</button><button onClick={() => onEdit(training)}><PencilLine size={14} /> {FRONT_TEXT.text041}</button><button disabled={completeTraining.isPending} onClick={() => void finish(training)}><Check size={14} /> {FRONT_TEXT.text042}</button></div></article>)}</div>}
    {authenticated && <Button className="my-training-create" onClick={onCreate}>{FRONT_TEXT.text036}{' '}<Plus /></Button>}
  </>
}

export function TrainingScreen({ onMenu, onBack, select, level, onLevelChange, authenticated, onLogin, onCreate, showMyTrainings, setShowMyTrainings, onEdit, onStartExercise }: { onMenu: () => void; onBack: () => void; select: (g: Group) => void; level: TrainingLevel; onLevelChange: (level: TrainingLevel) => void; authenticated: boolean; onLogin: () => void; onCreate: () => void; showMyTrainings: boolean; setShowMyTrainings: (show: boolean) => void; onEdit: (training: CustomTraining) => void; onStartExercise: (exercise: Exercise) => void }) {
  return <><AppHeader title={FRONT_TEXT.text162} onMenu={onMenu} onBack={onBack} /><HeroStrip eyebrow={FRONT_TEXT.text163} title={FRONT_TEXT.text164} /><main className={`page-content zone-selector ${authenticated ? '' : 'restricted-screen'}`}>
    <div className={authenticated ? '' : 'restricted-content'}>{showMyTrainings ? <MyTrainingsSection authenticated={authenticated} onLogin={onLogin} onCreate={onCreate} onBack={() => setShowMyTrainings(false)} onEdit={onEdit} onStartExercise={onStartExercise} /> : <><div className="level-pills">{TRAINING_LEVELS.map((item) => <button key={item.value} className={level === item.value ? 'active' : ''} onClick={() => onLevelChange(item.value)}>{item.label}</button>)}</div>
      <h3>{FRONT_TEXT.text043}</h3>
       <div className="workout-grid">{MUSCLE_GROUPS.map((group) => {
         const isWholeBody = group.name === TRAINING_CARD_IMAGE.wholeBodyGroup
         const isCardio = group.name === TRAINING_CARD_IMAGE.cardioGroup
         const focus = isWholeBody || isCardio ? TRAINING_CARD_IMAGE.centeredPosition : TRAINING_CARD_IMAGE.focus[group.name]
         const photoSize = isWholeBody ? TRAINING_CARD_IMAGE.wholeBodySize : isCardio ? TRAINING_CARD_IMAGE.cardioSize : TRAINING_CARD_IMAGE.focusedSize
          return <button key={group.name} className={isCardio ? 'cardio-tile' : undefined} onClick={() => select(group.name)}><div className="muscle-visual" style={{ backgroundImage: `${TRAINING_CARD_IMAGE.overlay}, url(${HERO_IMAGE})`, backgroundSize: `${TRAINING_CARD_IMAGE.backgroundSize}, ${photoSize}`, backgroundRepeat: TRAINING_CARD_IMAGE.backgroundRepeat, backgroundColor: TRAINING_CARD_IMAGE.backgroundColor, backgroundPosition: `${TRAINING_CARD_IMAGE.centeredPosition}, ${focus}` }}><Dumbbell /></div><strong>{group.name}</strong><small>{group.meta}</small><ChevronRight /></button>
        })}</div></>}</div>{!authenticated && <RestrictedOverlay onLogin={onLogin} />}
  </main></>
}
