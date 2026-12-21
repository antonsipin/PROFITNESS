import { useRef, useState } from 'react'
import { AppHeader } from '../../components/AppHeader/AppHeader'
import { HeroStrip } from '../../components/HeroStrip/HeroStrip'
import './TrainingBuilderScreen.module.scss'
import { Button } from '../../components/Button/Button'


import { FRONT_TEXT } from '../../text.constants'
import { FRONT_ERRORS } from '../../errors'

import { api, chatApi, trainingApi } from '../../api/client'
import { useExercises, useSaveCustomTraining, useUpdateCustomTraining } from '../../api/hooks'



import type { CustomTraining } from '../../Types'
import { Check, Dumbbell, FileText, Sparkles, Plus, LoaderCircle } from 'lucide-react'
import { MUSCLE_GROUPS, MUSCLE_GROUP_NAMES } from '../../constants'
import type { Exercise, Group } from '../../Types'


export function CreateScreen({ onMenu, onBack, onSaved, onLogin, authenticated, initialTraining }: { onMenu: () => void; onBack: () => void; onSaved: () => void; onLogin: () => void; authenticated: boolean; initialTraining: CustomTraining | null }) {
  const [title, setTitle] = useState(initialTraining?.title ?? FRONT_TEXT.text200)
  const [mode, setMode] = useState<'videos' | 'manual' | 'ai'>(initialTraining ? 'manual' : 'videos')
  const [group, setGroup] = useState<Group>(MUSCLE_GROUPS[1].name)
  const [selected, setSelected] = useState<Exercise[]>([])
  const [prompt, setPrompt] = useState('')
  const [generating, setGenerating] = useState(false)
  const editor = useRef<HTMLDivElement>(null)
  const [notice, setNotice] = useState('')
  const [saving, setSaving] = useState(false)
  const saveTraining = useSaveCustomTraining()
  const updateTraining = useUpdateCustomTraining()
  const exercises = useExercises(group)
  const format = (command: string) => document.execCommand(command)
  const addExercise = (item: Exercise) => {
    setSelected((current) => current.some((exercise) => exercise.id === item.id) ? current : [...current, item])
    if (editor.current) editor.current.innerText = `${editor.current.innerText}${editor.current.innerText ? '\n' : ''}${FRONT_TEXT.builderSetLine(item.name)}`
  }
  const generateWithAi = async () => {
    if (!prompt.trim()) return
    setGenerating(true)
    setNotice('')
    try {
      const response = await chatApi.send(FRONT_TEXT.builderAiPrompt(prompt))
      if (editor.current) editor.current.innerText = response.content
      setMode('manual')
    } catch (error) { setNotice(error instanceof Error ? error.message : FRONT_ERRORS.saveTraining) }
    finally { setGenerating(false) }
  }
  const save = async () => {
    if (!authenticated) { setNotice(FRONT_TEXT.text201); return }
    setSaving(true)
    setNotice('')
    try {
      const content = editor.current?.innerText ?? ''
      if (initialTraining) await updateTraining.mutateAsync({ id: initialTraining.id, title, content })
      else await saveTraining.mutateAsync({ title, content })
      setNotice(initialTraining ? FRONT_TEXT.text202 : FRONT_TEXT.text203)
      onSaved()
    }
    catch (error) { setNotice(error instanceof Error ? error.message : FRONT_ERRORS.saveTraining) }
    finally { setSaving(false) }
  }
  return <><AppHeader title={initialTraining ? FRONT_TEXT.text204 : FRONT_TEXT.text036} onMenu={onMenu} onBack={onBack} /><HeroStrip eyebrow={FRONT_TEXT.text205} title={initialTraining ? FRONT_TEXT.text206 : FRONT_TEXT.text207} /><main className="page-content">
    {!initialTraining && <section className="builder-options" aria-label="Способ создания тренировки">
      <button type="button" className={mode === 'videos' ? 'selected' : ''} onClick={() => setMode('videos')}><Dumbbell /><span><b>{FRONT_TEXT.builderVideoOption}</b><small>{FRONT_TEXT.builderVideoDescription}</small></span></button>
      <button type="button" className={mode === 'manual' ? 'selected' : ''} onClick={() => setMode('manual')}><FileText /><span><b>{FRONT_TEXT.builderManualOption}</b><small>{FRONT_TEXT.builderManualDescription}</small></span></button>
      <button type="button" className={mode === 'ai' ? 'selected' : ''} onClick={() => setMode('ai')}><Sparkles /><span><b>{FRONT_TEXT.builderAiOption}</b><small>{FRONT_TEXT.builderAiDescription}</small></span></button>
    </section>}
    {mode === 'videos' && !initialTraining && <section className="builder-exercise-picker">
      <label className="input-label">{FRONT_TEXT.builderMuscleGroup}<select value={group} onChange={(event) => setGroup(event.target.value as Group)}>{MUSCLE_GROUPS.filter((item) => item.name !== MUSCLE_GROUP_NAMES.wholeBody).map((item) => <option key={item.name} value={item.name}>{item.name}</option>)}</select></label>
      {selected.length > 0 && <p className="builder-selected">{FRONT_TEXT.builderAddedCount(selected.length)}</p>}
      <div className="builder-exercise-list">{exercises.isLoading ? <p>{FRONT_TEXT.text168}</p> : exercises.data?.map((item) => <button type="button" key={item.id} onClick={() => addExercise(item)}><img src={item.animationUrl || item.image} alt="" loading="lazy" /><span><b>{item.name}</b><small>{item.muscleGroup}</small></span><Plus /></button>)}</div>
    </section>}
    {mode === 'ai' && <section className="builder-ai"><label className="input-label">{FRONT_TEXT.builderAiLabel}<textarea value={prompt} onChange={(event) => setPrompt(event.target.value)} placeholder={FRONT_TEXT.builderAiPlaceholder} /></label><Button disabled={generating || !prompt.trim()} onClick={generateWithAi}>{generating ? FRONT_TEXT.builderAiLoading : FRONT_TEXT.builderAiButton} {generating ? <LoaderCircle /> : <Sparkles />}</Button></section>}
    <label className="input-label">{FRONT_TEXT.text081}<input value={title} onChange={(e) => setTitle(e.target.value)} /></label>
    <label className="input-label">{FRONT_TEXT.text082}</label>
    <div className="editor-toolbar"><button onClick={() => format('bold')}><b>{FRONT_TEXT.text083}</b></button><button onClick={() => format('italic')}><i>{FRONT_TEXT.text084}</i></button><button onClick={() => format('insertUnorderedList')}>{FRONT_TEXT.text085}</button><button onClick={() => format('formatBlock')}>{FRONT_TEXT.text086}</button></div>
    <div ref={editor} className="rich-editor" contentEditable suppressContentEditableWarning>{initialTraining ? initialTraining.content : <>{FRONT_TEXT.text087}<br /><br /><b>{FRONT_TEXT.text088}</b><br />{FRONT_TEXT.text089}<br />{FRONT_TEXT.text090}<br />{FRONT_TEXT.text091}</>}</div>
    {notice && <p className={notice.includes(FRONT_TEXT.text177) ? 'api-success' : 'api-error'}>{notice}</p>}{notice.includes(FRONT_TEXT.text155) && <button className="auth-inline" onClick={onLogin}>{FRONT_TEXT.text031}</button>}
    <Button disabled={saving} onClick={save}>{saving ? FRONT_TEXT.text156 : initialTraining ? FRONT_TEXT.text208 : FRONT_TEXT.text209} <Check /></Button>
  </main></>
}
