import { useState } from 'react'
import { AppHeader } from '../../components/AppHeader/AppHeader'
import { HeroStrip } from '../../components/HeroStrip/HeroStrip'
import './TrainingBuilderScreen.module.scss'
import { Button } from '../../components/Button/Button'
import { Spinner } from '../../components/Spinner/Spinner'


import { FRONT_TEXT } from '../../text.constants'
import { FRONT_ERRORS } from '../../errors'

import { chatApi, getExerciseMediaFallbackUrl } from '../../api/client'
import { useExercises, useSaveCustomTraining, useUpdateCustomTraining } from '../../api/hooks'



import type { CustomTraining } from '../../Types'
import { Check, Dumbbell, FileText, Sparkles, Plus, LoaderCircle } from 'lucide-react'
import { MUSCLE_GROUPS, MUSCLE_GROUP_NAMES } from '../../constants'
import type { Exercise, Group } from '../../Types'
import { trainingTitleFromDescription } from '../../utils/trainingTitle'


export function CreateScreen({ onMenu, onBack, onSaved, onLogin, authenticated, initialTraining }: { onMenu: () => void; onBack: () => void; onSaved: () => void; onLogin: () => void; authenticated: boolean; initialTraining: CustomTraining | null }) {
  const [title, setTitle] = useState(initialTraining?.title ?? FRONT_TEXT.text200)
  const [mode, setMode] = useState<'videos' | 'manual' | 'ai' | null>(initialTraining ? 'manual' : null)
  const [description, setDescription] = useState(initialTraining?.content ?? '')
  const [group, setGroup] = useState<Group>(MUSCLE_GROUPS[1].name)
  const [selected, setSelected] = useState<Exercise[]>([])
  const [exerciseMessage, setExerciseMessage] = useState('')
  const [prompt, setPrompt] = useState('')
  const [aiPlanReady, setAiPlanReady] = useState(false)
  const [generating, setGenerating] = useState(false)
  const [notice, setNotice] = useState('')
  const [saving, setSaving] = useState(false)
  const saveTraining = useSaveCustomTraining()
  const updateTraining = useUpdateCustomTraining()
  const exercises = useExercises(group)
  const addExercise = (item: Exercise) => {
    if (selected.some((exercise) => exercise.id === item.id)) {
      setExerciseMessage(FRONT_TEXT.builderExerciseAlreadyAdded)
      return
    }
    setSelected((current) => [...current, item])
    setDescription((current) => `${current}${current ? '\n' : ''}${FRONT_TEXT.builderSetLine(item.name)}`)
    setExerciseMessage(FRONT_TEXT.builderExerciseAdded)
  }
  const generateWithAi = async () => {
    if (!prompt.trim()) return
    setGenerating(true)
    setNotice('')
    try {
      const response = await chatApi.send(FRONT_TEXT.builderAiPrompt(prompt))
      setDescription(response.content)
      setTitle(trainingTitleFromDescription(response.content) ?? FRONT_TEXT.text200)
      setAiPlanReady(true)
    } catch (error) { setNotice(error instanceof Error ? error.message : FRONT_ERRORS.saveTraining) }
    finally { setGenerating(false) }
  }
  const save = async () => {
    if (!authenticated) { setNotice(FRONT_TEXT.text201); return }
    setSaving(true)
    setNotice('')
    try {
      if (initialTraining) await updateTraining.mutateAsync({ id: initialTraining.id, title, content: description })
      else await saveTraining.mutateAsync({ title, content: description })
      setNotice(initialTraining ? FRONT_TEXT.text202 : FRONT_TEXT.text203)
      onSaved()
    }
    catch (error) { setNotice(error instanceof Error ? error.message : FRONT_ERRORS.saveTraining) }
    finally { setSaving(false) }
  }
  const trainingFields = <><label className="input-label builder-field-label">{FRONT_TEXT.text081}<input value={title} onChange={(event) => setTitle(event.target.value)} /></label><label className="input-label builder-field-label">{FRONT_TEXT.text082}<textarea className="builder-description" value={description} onChange={(event) => setDescription(event.target.value)} /></label></>
  return <><AppHeader title={initialTraining ? FRONT_TEXT.text204 : FRONT_TEXT.text036} onMenu={onMenu} onBack={onBack} /><HeroStrip eyebrow={FRONT_TEXT.text205} title={initialTraining ? FRONT_TEXT.text206 : FRONT_TEXT.text207} /><main className={`page-content builder-page ${mode ? `builder-mode-${mode}` : ''}`}>
    {!initialTraining && !mode && <section className="builder-options" aria-label="Способ создания тренировки">
      <button type="button" onClick={() => { setDescription(''); setMode('videos') }}><Dumbbell /><span><b>{FRONT_TEXT.builderVideoOption}</b><small>{FRONT_TEXT.builderVideoDescription}</small></span></button>
      <button type="button" onClick={() => { setDescription(FRONT_TEXT.builderManualDefault); setMode('manual') }}><FileText /><span><b>{FRONT_TEXT.builderManualOption}</b><small>{FRONT_TEXT.builderManualDescription}</small></span></button>
      <button type="button" onClick={() => setMode('ai')}><Sparkles /><span><b>{FRONT_TEXT.builderAiOption}</b><small>{FRONT_TEXT.builderAiDescription}</small></span></button>
    </section>}
    {mode && !initialTraining && <button type="button" className="builder-back" onClick={() => setMode(null)}><span aria-hidden="true">←</span>{FRONT_TEXT.builderBack}</button>}
    {mode === 'videos' && !initialTraining && <section className="builder-exercise-picker"><h2>{FRONT_TEXT.builderVideoOption}</h2>
      <label className="input-label builder-field-label">{FRONT_TEXT.text081}<input value={title} onChange={(event) => setTitle(event.target.value)} /></label>
      <label className="input-label"><select aria-label={FRONT_TEXT.builderMuscleGroup} value={group} onChange={(event) => setGroup(event.target.value as Group)}>{MUSCLE_GROUPS.filter((item) => item.name !== MUSCLE_GROUP_NAMES.wholeBody).map((item) => <option key={item.name} value={item.name}>{item.name}</option>)}</select></label>
      {exerciseMessage && <p className="builder-selected" role="status">{exerciseMessage}</p>}
      {selected.length > 0 && <p className="builder-selected">{FRONT_TEXT.builderAddedCount(selected.length)}</p>}
      <div className="builder-exercise-list">{exercises.isLoading ? <p className="exercise-loading"><Spinner />{FRONT_TEXT.text168}</p> : exercises.data?.map((item) => { const mediaUrl = item.animationUrl || item.image; return <button type="button" key={item.id} onClick={() => addExercise(item)}><img src={mediaUrl} alt="" loading="lazy" onError={(event) => { const fallback = getExerciseMediaFallbackUrl(mediaUrl); if (fallback && event.currentTarget.src !== fallback) event.currentTarget.src = fallback }} /><span><b>{item.name}</b><small>{item.muscleGroup}</small></span><Plus /></button> })}</div>
    </section>}
    {mode === 'manual' && <section className="builder-manual"><h2>{FRONT_TEXT.builderManualOption}</h2>{trainingFields}</section>}
    {mode === 'ai' && <section className={`builder-ai ${aiPlanReady ? 'has-plan' : ''}`}><h2>{FRONT_TEXT.builderAiOption}</h2>{aiPlanReady ? <><button type="button" className="builder-back builder-ai-regenerate" onClick={() => { setAiPlanReady(false); setPrompt('') }}><span aria-hidden="true">←</span>{FRONT_TEXT.builderAiOtherPlan}</button><label className="input-label builder-field-label builder-ai-title">{FRONT_TEXT.text081}<input value={title} onChange={(event) => setTitle(event.target.value)} /></label><textarea className="builder-description builder-ai-result" aria-label={FRONT_TEXT.text082} value={description} readOnly /><Button disabled={saving} onClick={save}>{saving ? FRONT_TEXT.text156 : FRONT_TEXT.text209} <Check /></Button></> : <><label className="input-label">{FRONT_TEXT.builderAiLabel}<textarea value={prompt} onChange={(event) => setPrompt(event.target.value)} placeholder={FRONT_TEXT.builderAiPlaceholder} /></label><Button disabled={generating || !prompt.trim()} onClick={generateWithAi}>{generating ? FRONT_TEXT.builderAiLoading : FRONT_TEXT.builderAiButton} {generating ? <LoaderCircle /> : <Sparkles />}</Button></>}</section>}
    {initialTraining && trainingFields}
    {notice && <p className={notice.includes(FRONT_TEXT.text177) ? 'api-success' : 'api-error'}>{notice}</p>}{notice.includes(FRONT_TEXT.text155) && <button className="auth-inline" onClick={onLogin}>{FRONT_TEXT.text031}</button>}
    {(mode === 'videos' || mode === 'manual' || initialTraining) && <Button disabled={saving} onClick={save}>{saving ? FRONT_TEXT.text156 : initialTraining ? FRONT_TEXT.text208 : FRONT_TEXT.text209} <Check /></Button>}
  </main></>
}
