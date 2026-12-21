
import './HomeScreen.module.scss'
import { UserAvatar } from '../../components/UserAvatar/UserAvatar'


import { IconButton } from '../../components/IconButton/IconButton'
import { FRONT_TEXT } from '../../text.constants'


import { api } from '../../api/client'
import { useApiHealth } from '../../api/hooks'

import { HERO_IMAGE } from '../../constants'
import type { Screen } from '../../Types'
import type { UserProfile } from '../../Types'
import { ChevronRight, Dumbbell, Menu, Plus } from 'lucide-react'


export function HomeScreen({ navigate, onMenu, onMyTrainings, user }: { navigate: (s: Screen) => void; onMenu: () => void; onMyTrainings: () => void; user: UserProfile | null }) {
  const health = useApiHealth()
  return <div className="home-screen">
    <div className="home-hero" style={{ backgroundImage: `linear-gradient(180deg, rgba(0,0,0,.16), rgba(0,0,0,.05) 50%, rgba(0,0,0,.96)), url(${HERO_IMAGE})` }}>
      <div className="home-nav"><IconButton label={FRONT_TEXT.text130} onClick={onMenu}><Menu /></IconButton><div className="brand light"><Dumbbell /><span>{FRONT_TEXT.text001}</span></div><UserAvatar user={user} size="small" className={health.isSuccess ? 'connected' : 'offline'} /></div>
      <div className="home-copy"><span>{FRONT_TEXT.text012}</span><h1>{FRONT_TEXT.text013}<br />{FRONT_TEXT.text014}</h1><p>{FRONT_TEXT.text015}<br />{FRONT_TEXT.text016}</p></div>
    </div>
    <div className="home-actions">
      <p className="section-kicker">{FRONT_TEXT.text017}</p>
      <button className="action-card featured" onClick={() => navigate('level')}><span className="number">{FRONT_TEXT.text018}</span><div><strong>{FRONT_TEXT.text019}</strong><small>{FRONT_TEXT.text020}</small></div><ChevronRight /></button>
      <button className="action-card" onClick={() => navigate('training')}><span className="number">{FRONT_TEXT.text021}</span><div><strong>{FRONT_TEXT.text022}</strong><small>{FRONT_TEXT.text023}</small></div><ChevronRight /></button>
      <button className="action-card" onClick={onMyTrainings}><span className="number">{FRONT_TEXT.homeMyTrainingsNumber}</span><div><strong>{FRONT_TEXT.text044}</strong><small>{FRONT_TEXT.text045}</small></div><ChevronRight /></button>
      <button className="action-card" onClick={() => navigate('create')}><span className="number">{FRONT_TEXT.homeCreateNumber}</span><div><strong>{FRONT_TEXT.text025}</strong><small>{FRONT_TEXT.text026}</small></div><Plus /></button>
    </div>
  </div>
}
