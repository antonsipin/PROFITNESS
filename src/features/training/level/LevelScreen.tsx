import { useEffect, useState } from 'react'
import { AppHeader } from '../../../components/AppHeader/AppHeader'
import { HeroStrip } from '../../../components/HeroStrip/HeroStrip'
import { RestrictedOverlay } from '../../../components/RestrictedOverlay/RestrictedOverlay'


import { Button } from '../../../components/Button/Button'

import { EmptyState } from '../../../components/EmptyState/EmptyState'

import { FRONT_TEXT, PLAN_SECTION_HEADER_PATTERN } from '../../../text.constants'

import { FRONT_ERRORS } from '../../../errors'

import { useQueryClient } from '@tanstack/react-query'

import { api, trainingApi } from '../../../api/client'

import { useCompleteCustomTraining, useCustomTrainings, useExerciseVideos, useExercises, useTrainingDay } from '../../../api/hooks'

import { APPROVED_EXERCISE_NAMES, HERO_IMAGE, LEVEL_CHOICES, LEVEL_DURATIONS, MUSCLE_GROUPS, TRAINING_LEVELS } from '../../../constants'

import type { Group } from '../../../Types'

import type { CustomTraining, Exercise, ExerciseVideo, TrainingLevel } from '../../../Types'

import { Activity, ArrowLeft, Check, ChevronRight, Clock3, Dumbbell, Flame, Footprints, PencilLine, Pause, Play, Plus, Trophy } from 'lucide-react'

import './LevelScreen.module.scss'



export function LevelScreen({ onMenu, goHome, authenticated, onLogin, selectedLevel, onLevelChange }: { onMenu: () => void; goHome: () => void; authenticated: boolean; onLogin: () => void; selectedLevel: TrainingLevel; onLevelChange: (level: TrainingLevel) => void }) {
  const [selected, setSelected] = useState<TrainingLevel>(selectedLevel)
  const [notice, setNotice] = useState('')
  const [saving, setSaving] = useState(false)
  useEffect(() => setSelected(selectedLevel), [selectedLevel])
  const levelIcons = { beginner: <Footprints />, prepared: <Flame />, pro: <Trophy /> }
  const save = async () => {
    if (!authenticated) { setNotice(FRONT_TEXT.text151); return }
    setSaving(true)
    setNotice('')
    try {
      await trainingApi.setLevel(selected)
      setNotice(FRONT_TEXT.text152)
      goHome()
    } catch (error) { setNotice(error instanceof Error ? error.message : FRONT_ERRORS.saveLevel) }
    finally { setSaving(false) }
  }
  return <><AppHeader title={FRONT_TEXT.text153} onMenu={onMenu} onBack={goHome} /><HeroStrip eyebrow={FRONT_TEXT.text154} title={FRONT_TEXT.text027} /><main className={`page-content ${authenticated ? '' : 'restricted-screen'}`}>
    <div className={authenticated ? '' : 'restricted-content'}><p className="intro">{FRONT_TEXT.text028}</p>
       <div className="level-list">{LEVEL_CHOICES.map((level, i) => <button key={level.value} className={selected === level.value ? 'selected' : ''} onClick={() => { setSelected(level.value); onLevelChange(level.value) }}><span className="level-index">{FRONT_TEXT.text029}{i + 1}</span><span className="level-icon">{levelIcons[level.value]}</span><span><strong>{level.name}</strong><small>{level.text}</small></span><i>{selected === level.value && <Check />}</i></button>)}</div>
       <div className="selection-note"><Check /><span>{FRONT_TEXT.text030}<strong>{LEVEL_CHOICES.find((level) => level.value === selected)?.name}</strong></span></div>
      {notice && <p className="api-error">{notice}</p>}{notice.includes(FRONT_TEXT.text155) && <button className="auth-inline" onClick={onLogin}>{FRONT_TEXT.text031}</button>}
       <Button disabled={saving} onClick={save}>{saving ? FRONT_TEXT.text156 : FRONT_TEXT.text157} <ChevronRight /></Button>
    </div>{!authenticated && <RestrictedOverlay onLogin={onLogin} />}
  </main></>
}
