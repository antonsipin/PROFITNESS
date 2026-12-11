import { useEffect, useState } from 'react'
import { Button } from '../Button/Button'
import { IconButton } from '../IconButton/IconButton'
import { FRONT_TEXT } from '../../text.constants'
import { FRONT_ERRORS } from '../../errors'
import { api, getMediaUrl } from '../../api/client'
import { useApiHealth } from '../../api/hooks'
import { HERO_IMAGE } from '../../constants'
import type { UserProfile } from '../../Types'
import { ArrowLeft, ChevronRight, Dumbbell, LockKeyhole, Menu, Zap } from 'lucide-react'
import './AppHeader.module.scss'

export function AppHeader({ title, onMenu, onBack }: { title: string; onMenu: () => void; onBack?: () => void }) {
  const health = useApiHealth()
  return (
    <header className="app-header">
      <IconButton label={onBack ? FRONT_TEXT.text129 : FRONT_TEXT.text130} onClick={onBack ?? onMenu}>
        {onBack ? <ArrowLeft size={22} /> : <Menu size={23} />}
      </IconButton>
      <div className="brand"><Dumbbell size={17} /><span>{FRONT_TEXT.text001}</span></div>
      <IconButton className={`api-indicator ${health.isSuccess ? 'connected' : ''}`} label={health.isSuccess ? FRONT_TEXT.text131 : FRONT_ERRORS.apiUnavailable} onClick={() => {}}><Zap size={21} /></IconButton>
      <h1>{title}</h1>
    </header>
  )
}
