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
import './HeroStrip.module.scss'

export function HeroStrip({ eyebrow, title }: { eyebrow?: string; title: string }) {
  return (
    <section className="hero-strip" style={{ backgroundImage: `linear-gradient(90deg, rgba(7,7,8,.92), rgba(7,7,8,.08)), url(${HERO_IMAGE})` }}>
      <div>{eyebrow && <span>{eyebrow}</span>}<h2>{title}</h2></div>
    </section>
  )
}
