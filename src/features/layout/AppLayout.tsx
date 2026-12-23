import { useEffect, useState, type ReactNode } from 'react'
import './AppLayout.module.scss'
import { UserAvatar } from '../../components/UserAvatar/UserAvatar'


import { IconButton } from '../../components/IconButton/IconButton'
import { FRONT_TEXT } from '../../text.constants'
import { FRONT_ERRORS } from '../../errors'

import { api } from '../../api/client'
import { useChatHistory, useProfile, useSendMessage } from '../../api/hooks'

import { TRAINING_LEVEL_NAMES } from '../../constants'
import type { Screen } from '../../Types'
import type { UserProfile } from '../../Types'
import { Activity, Bell, BarChart3, ChevronRight, CircleUserRound, Dumbbell, LifeBuoy, LogOut, PencilLine, Send, Sparkles, Star, Trophy, UserPlus, UserRound, Users, X } from 'lucide-react'


export function BottomTabs({ active, navigate, authenticated, isMyTrainings, onTraining, onMyTrainings }: { active: Screen; navigate: (screen: Screen) => void; authenticated: boolean; isMyTrainings: boolean; onTraining: () => void; onMyTrainings: () => void }) {
  const tabs: { label: string; screen: Screen; icon: ReactNode; action?: () => void; myTrainings?: boolean }[] = [
    { label: authenticated ? FRONT_TEXT.text133 : FRONT_TEXT.text134, screen: 'profile', icon: <UserRound /> },
    { label: FRONT_TEXT.text135, screen: 'training', icon: <Dumbbell />, action: onTraining },
    { label: FRONT_TEXT.text044, screen: 'training', icon: <Trophy />, action: onMyTrainings, myTrainings: true },
    { label: FRONT_TEXT.text137, screen: 'progress', icon: <BarChart3 /> },
    { label: FRONT_TEXT.text138, screen: 'feed', icon: <Activity /> },
  ]
  return <nav className="bottom-tabs">{tabs.map((tab) => <button key={tab.label} className={`${(active === tab.screen && (tab.myTrainings ? isMyTrainings : tab.screen !== 'training' || !isMyTrainings)) || (tab.screen === 'profile' && active === 'login') ? 'active' : ''} ${!authenticated && ['training', 'progress'].includes(tab.screen) ? 'locked' : ''}`} onClick={() => tab.action ? tab.action() : navigate(tab.screen === 'profile' && !authenticated ? 'login' : tab.screen)}>{tab.icon}<span>{tab.label}</span></button>)}</nav>
}

export function SidePanel({ open, close, navigate, logout, authenticated, user, onMyTrainings }: { open: boolean; close: () => void; navigate: (screen: Screen) => void; logout: () => void; authenticated: boolean; user: UserProfile | null; onMyTrainings: () => void }) {
  const profile = useProfile(open && authenticated)
  const currentUser = profile.data ?? user
  const name = currentUser?.fullName ?? (!authenticated ? FRONT_TEXT.text140 : profile.isLoading ? FRONT_TEXT.text139 : FRONT_ERRORS.profileUnavailable)
  const levels = TRAINING_LEVEL_NAMES
  const level = currentUser ? levels[currentUser.level] ?? currentUser.level : ''
  const items: { label: string; screen?: Screen; icon: ReactNode; action?: () => void; disabled?: boolean }[] = [
    ...(authenticated ? [{ label: FRONT_TEXT.text141, screen: 'profile' as Screen, icon: <CircleUserRound /> }] : []),
    { label: FRONT_TEXT.text142, screen: 'level', icon: <Trophy /> },
    { label: FRONT_TEXT.text022, screen: 'training', icon: <Dumbbell /> },
    { label: FRONT_TEXT.text044, screen: 'training', icon: <Dumbbell />, action: onMyTrainings },
    { label: FRONT_TEXT.text025, screen: 'create', icon: <PencilLine /> },
    { label: FRONT_TEXT.text143, screen: 'premium', icon: <Star /> },
    { label: FRONT_TEXT.drawerCommunity, icon: <Users />, disabled: true },
    { label: FRONT_TEXT.drawerCoachingStaff, icon: <Dumbbell />, disabled: true },
    { label: FRONT_TEXT.drawerNotifications, icon: <Bell />, disabled: true },
    { label: FRONT_TEXT.drawerInviteFriend, icon: <UserPlus />, disabled: true },
    { label: FRONT_TEXT.drawerSupport, icon: <LifeBuoy />, disabled: true },
  ]
  return <>
    <div className={`drawer-backdrop ${open ? 'open' : ''}`} onClick={close} />
    <aside className={`side-panel ${open ? 'open' : ''}`}>
      <div className="drawer-top"><div className="brand"><Dumbbell size={18} /><span>{FRONT_TEXT.text001}</span></div><IconButton label={FRONT_TEXT.text144} onClick={close}><X /></IconButton></div>
      <button type="button" className={`drawer-profile ${authenticated ? '' : 'auth-link'}`} onClick={() => { if (!authenticated) { navigate('login'); close() } }}><UserAvatar user={currentUser} /><div><strong>{name}</strong>{authenticated && <span>{level}</span>}</div>{!authenticated && <ChevronRight />}</button>
      <nav>{items.map((item) => <button type="button" key={item.label} disabled={item.disabled} onClick={() => { if (item.disabled) return; if (item.action) item.action(); else if (item.screen) navigate(!authenticated && item.screen === 'profile' ? 'login' : item.screen); close() }}>{item.icon}<span>{item.label}</span><ChevronRight /></button>)}</nav>
      {authenticated && <button className="logout" onClick={logout}><LogOut /><span>{FRONT_TEXT.text145}</span></button>}
    </aside>
  </>
}

export function ChatWidget({ onLogin }: { onLogin: () => void }) {
  const [open, setOpen] = useState(false)
  const [text, setText] = useState('')
  const [messages, setMessages] = useState<{ who: 'ai' | 'user'; text: string }[]>([
    { who: 'ai', text: FRONT_TEXT.text146 },
  ])
  const authenticated = Boolean(localStorage.getItem('accessToken'))
  const history = useChatHistory(open && authenticated)
  const sendMessage = useSendMessage()
  useEffect(() => {
    if (!authenticated) {
      setMessages([{ who: 'ai', text: FRONT_TEXT.text146 }])
      return
    }
    if (history.data) setMessages(history.data.map((message) => ({ who: message.role === 'assistant' ? 'ai' : 'user', text: message.content })))
  }, [authenticated, history.data])
  const send = async () => {
    if (!text.trim()) return
    if (!authenticated) { onLogin(); return }
    const message = text.trim()
    setText('')
    setMessages((current) => [...current, { who: 'user', text: message }])
    try { await sendMessage.mutateAsync(message) }
    catch (error) { setMessages((current) => [...current, { who: 'ai', text: error instanceof Error ? error.message : FRONT_ERRORS.sendMessage }]) }
  }
  return <>
    <button className="chat-fab" onClick={() => setOpen(true)} aria-label={FRONT_TEXT.text147}><img src="/images/gym-hero.png" alt="" /><span>{FRONT_TEXT.text004}</span></button>
    <div className={`chat-sheet ${open ? 'open' : ''}`}>
      <div className={`chat-head ${open ? '' : 'collapsed'}`} role={open ? undefined : 'button'} tabIndex={open ? undefined : 0} aria-label={open ? undefined : FRONT_TEXT.text148} onClick={open ? undefined : () => setOpen(true)} onKeyDown={open ? undefined : (event) => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); setOpen(true) } }}><div className="ai-mark"><Sparkles /></div><div><strong>{FRONT_TEXT.text005}</strong><span><i /> {FRONT_TEXT.text006}</span></div><IconButton label={FRONT_TEXT.text149} onClick={(event) => { event.stopPropagation(); setOpen(false) }}><X /></IconButton></div>
      <div className="messages">{messages.map((m, i) => <div key={i} className={`message ${m.who}`}>{m.text}</div>)}{history.isLoading && <div className="message ai">{FRONT_TEXT.text007}</div>}</div>
      {!authenticated && <button className="auth-inline" onClick={onLogin}>{FRONT_TEXT.text008}</button>}
      <div className="quick-prompts"><button onClick={() => setText(FRONT_TEXT.text009)}>{FRONT_TEXT.text009}</button><button onClick={() => setText(FRONT_TEXT.text010)}>{FRONT_TEXT.text011}</button></div>
      <div className="chat-input"><textarea value={text} onChange={(e) => setText(e.target.value)} placeholder={FRONT_TEXT.text150} /><button disabled={sendMessage.isPending} onClick={send}><Send /></button></div>
    </div>
  </>
}
