import { useRef, useState } from 'react'
import { AppHeader } from '../../components/AppHeader/AppHeader'
import { HeroStrip } from '../../components/HeroStrip/HeroStrip'
import './TrainingBuilderScreen.module.scss'
import { Button } from '../../components/Button/Button'


import { FRONT_TEXT } from '../../text.constants'
import { FRONT_ERRORS } from '../../errors'

import { api } from '../../api/client'
import { useSaveCustomTraining, useUpdateCustomTraining } from '../../api/hooks'



import type { CustomTraining } from '../../Types'
import { Check } from 'lucide-react'


export function CreateScreen({ onMenu, onBack, onSaved, onLogin, authenticated, initialTraining }: { onMenu: () => void; onBack: () => void; onSaved: () => void; onLogin: () => void; authenticated: boolean; initialTraining: CustomTraining | null }) {
  const [title, setTitle] = useState(initialTraining?.title ?? FRONT_TEXT.text200)
  const editor = useRef<HTMLDivElement>(null)
  const [notice, setNotice] = useState('')
  const [saving, setSaving] = useState(false)
  const saveTraining = useSaveCustomTraining()
  const updateTraining = useUpdateCustomTraining()
  const format = (command: string) => document.execCommand(command)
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
    <label className="input-label">{FRONT_TEXT.text081}<input value={title} onChange={(e) => setTitle(e.target.value)} /></label>
    <label className="input-label">{FRONT_TEXT.text082}</label>
    <div className="editor-toolbar"><button onClick={() => format('bold')}><b>{FRONT_TEXT.text083}</b></button><button onClick={() => format('italic')}><i>{FRONT_TEXT.text084}</i></button><button onClick={() => format('insertUnorderedList')}>{FRONT_TEXT.text085}</button><button onClick={() => format('formatBlock')}>{FRONT_TEXT.text086}</button></div>
    <div ref={editor} className="rich-editor" contentEditable suppressContentEditableWarning>{initialTraining ? initialTraining.content : <>{FRONT_TEXT.text087}<br /><br /><b>{FRONT_TEXT.text088}</b><br />{FRONT_TEXT.text089}<br />{FRONT_TEXT.text090}<br />{FRONT_TEXT.text091}</>}</div>
    {notice && <p className={notice.includes(FRONT_TEXT.text177) ? 'api-success' : 'api-error'}>{notice}</p>}{notice.includes(FRONT_TEXT.text155) && <button className="auth-inline" onClick={onLogin}>{FRONT_TEXT.text031}</button>}
    <Button disabled={saving} onClick={save}>{saving ? FRONT_TEXT.text156 : initialTraining ? FRONT_TEXT.text208 : FRONT_TEXT.text209} <Check /></Button>
  </main></>
}
