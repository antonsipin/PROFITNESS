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
import './RestrictedOverlay.module.scss'

export function RestrictedOverlay({ onLogin }: { onLogin: () => void }) {
  return <section className="restricted-overlay"><LockKeyhole /><strong>{FRONT_TEXT.text002}</strong><Button onClick={onLogin}>{FRONT_TEXT.text003}{' '}<ChevronRight /></Button></section>
}
