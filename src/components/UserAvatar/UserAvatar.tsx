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
import './UserAvatar.module.scss'

export function UserAvatar({ user, size, className = '' }: { user: Pick<UserProfile, 'fullName' | 'avatarUrl'> | null | undefined; size?: 'small' | 'large'; className?: string }) {
  const [imageFailed, setImageFailed] = useState(false)
  useEffect(() => setImageFailed(false), [user?.avatarUrl])
  const initials = user?.fullName?.trim().split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]).join('').toUpperCase() || 'PF'
  const image = user?.avatarUrl && !imageFailed ? getMediaUrl(user.avatarUrl) : ''
  return <span className={`avatar ${size ?? ''} ${image ? 'has-image' : ''} ${className}`.trim()}>{image ? <img src={image} alt={user?.fullName ? FRONT_TEXT.avatarAlt(user.fullName) : FRONT_TEXT.text132} onError={() => setImageFailed(true)} /> : initials}</span>
}
