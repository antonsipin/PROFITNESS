import { useRef, useState, type ChangeEvent, type FormEvent } from 'react'
import { AppHeader } from '../../components/AppHeader/AppHeader'
import { HeroStrip } from '../../components/HeroStrip/HeroStrip'
import { UserAvatar } from '../../components/UserAvatar/UserAvatar'
import './ProfileScreen.module.scss'



import { FRONT_TEXT } from '../../text.constants'
import { FRONT_ERRORS } from '../../errors'

import { api } from '../../api/client'
import { useProfile, useProgress, useUpdateProfile, useUploadAvatar } from '../../api/hooks'
import { TRAINING_LEVEL_NAMES } from '../../constants'


import type { Screen } from '../../Types'

import { Camera, Check, Clock3, Dumbbell, PencilLine, X } from 'lucide-react'


export function ProfileScreen({ onMenu, navigate }: { onMenu: () => void; navigate: (s: Screen) => void }) {
  const { data: profile, isLoading, error } = useProfile()
  const { data: progress } = useProgress()
  const updateProfile = useUpdateProfile()
  const uploadAvatar = useUploadAvatar()
  const avatarInput = useRef<HTMLInputElement>(null)
  const [editing, setEditing] = useState(false)
  const [firstName, setFirstName] = useState('')
  const [lastName, setLastName] = useState('')
  const [height, setHeight] = useState('')
  const [weight, setWeight] = useState('')
  const [notice, setNotice] = useState('')
  const [noticeError, setNoticeError] = useState(false)
  const name = profile?.fullName ?? FRONT_TEXT.text182
  const completed = progress?.completed ?? 0
  const historyCutoff = Date.now() - 30 * 24 * 60 * 60 * 1000
  const weightHistory = [...(progress?.weightEntries ?? [])]
    .sort((first, second) => new Date(first.recordedAt).getTime() - new Date(second.recordedAt).getTime())
    .filter((entry) => new Date(entry.recordedAt).getTime() >= historyCutoff)
    .slice(-12)
  const latestWeight = weightHistory.at(-1)?.weight ?? progress?.currentWeight ?? profile?.weight ?? null
  const initialWeight = weightHistory[0]?.weight ?? latestWeight
  const weightDelta = latestWeight !== null && initialWeight !== null ? latestWeight - initialWeight : 0
  const historyWeights = weightHistory.map((entry) => entry.weight)
  const minHistoryWeight = historyWeights.length ? Math.min(...historyWeights) : (latestWeight ?? 0) - 0.5
  const maxHistoryWeight = historyWeights.length ? Math.max(...historyWeights) : (latestWeight ?? 0) + 0.5
  const weightRange = Math.max(0.5, maxHistoryWeight - minHistoryWeight)
  const chartWeightValues = weightHistory.length ? weightHistory : latestWeight === null ? [] : [{ weight: latestWeight, recordedAt: new Date().toISOString(), id: 'current-weight' }]
  const weightChartPoints = chartWeightValues.map((entry) => {
    const time = new Date(entry.recordedAt).getTime()
    const start = chartWeightValues.length > 1 ? new Date(chartWeightValues[0].recordedAt).getTime() : time - 15 * 86400000
    const end = chartWeightValues.length > 1 ? new Date(chartWeightValues.at(-1)!.recordedAt).getTime() : time + 15 * 86400000
    const x = end === start ? 160 : (time - start) / (end - start) * 320
    const y = 12 + (maxHistoryWeight - entry.weight) / weightRange * 66
    return { x, y }
  })
  const weightCurve = weightChartPoints.length > 1
    ? weightChartPoints.reduce((path, point, index, points) => {
      if (index === 0) return `M ${point.x} ${point.y}`
      const previous = points[index - 1]
      const midX = (previous.x + point.x) / 2
      const midY = (previous.y + point.y) / 2
      return `${path} Q ${previous.x} ${previous.y} ${midX} ${midY}${index === points.length - 1 ? ` T ${point.x} ${point.y}` : ''}`
    }, '')
    : weightChartPoints.length === 1 ? `M 0 ${weightChartPoints[0].y} Q 160 ${weightChartPoints[0].y} 320 ${weightChartPoints[0].y}` : ''
  const weightMonthLabels = Array.from({ length: 4 }, (_, index) => {
    const date = new Date()
    date.setMonth(date.getMonth() - (3 - index))
    return date.toLocaleDateString('ru-RU', { month: 'short' })
  })

  const openEditor = () => {
    const parts = (profile?.fullName ?? '').trim().split(/\s+/).filter(Boolean)
    setFirstName(parts[0] ?? '')
    setLastName(parts.slice(1).join(' '))
    setHeight(profile?.height ? String(profile.height) : '')
    setWeight(profile?.weight ? String(profile.weight) : '')
    setNotice('')
    setNoticeError(false)
    setEditing(true)
  }

  const saveProfile = async (event: FormEvent) => {
    event.preventDefault()
    if (!firstName.trim()) {
      setNotice(FRONT_TEXT.text183)
      setNoticeError(true)
      return
    }
    const parsedHeight = height.trim() ? Number(height.replace(',', '.')) : 0
    const parsedWeight = weight.trim() ? Number(weight.replace(',', '.')) : 0
    if (!Number.isFinite(parsedHeight) || parsedHeight < 0 || parsedHeight > 300 || !Number.isFinite(parsedWeight) || parsedWeight < 0 || parsedWeight > 500) {
      setNotice(FRONT_ERRORS.invalidHeightOrWeight)
      setNoticeError(true)
      return
    }
    try {
      await updateProfile.mutateAsync({
        fullName: [firstName.trim(), lastName.trim()].filter(Boolean).join(' '),
        height: Math.round(parsedHeight * 10) / 10,
        weight: Math.round(parsedWeight * 10) / 10,
      })
      setEditing(false)
      setNotice(FRONT_TEXT.text184)
      setNoticeError(false)
    } catch (saveError) {
      setNotice(saveError instanceof Error ? saveError.message : FRONT_ERRORS.saveProfile)
      setNoticeError(true)
    }
  }

  const changeAvatar = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    if (!['image/jpeg', 'image/png', 'image/webp', 'image/gif'].includes(file.type)) {
      setNotice(FRONT_TEXT.text185)
      setNoticeError(true)
      return
    }
    if (file.size > 8 * 1024 * 1024) {
      setNotice(FRONT_TEXT.text186)
      setNoticeError(true)
      return
    }
    try {
      await uploadAvatar.mutateAsync(file)
      setNotice(FRONT_TEXT.text187)
      setNoticeError(false)
    } catch (uploadError) {
      setNotice(uploadError instanceof Error ? uploadError.message : FRONT_ERRORS.uploadPhoto)
      setNoticeError(true)
    }
  }

  return <><AppHeader title={FRONT_TEXT.text188} onMenu={onMenu} onBack={() => navigate('home')} /><HeroStrip eyebrow={FRONT_TEXT.text189} title={name.toUpperCase()} /><main className="page-content profile-page">
    {error && <div className="api-error">{isLoading ? FRONT_TEXT.text190 : FRONT_TEXT.text191}<button className="auth-inline" onClick={() => navigate('login')}>{FRONT_TEXT.text060}</button></div>}
    <div className="profile-card">
      <input ref={avatarInput} className="profile-avatar-input" type="file" accept="image/jpeg,image/png,image/webp,image/gif" onChange={changeAvatar} aria-label={FRONT_TEXT.text192} />
      <button type="button" className="profile-avatar-button" onClick={() => avatarInput.current?.click()} disabled={uploadAvatar.isPending} aria-label={FRONT_TEXT.text193} title={FRONT_TEXT.text193}>
        <UserAvatar user={profile} size="large" />
        <span className="profile-avatar-badge">{uploadAvatar.isPending ? <Clock3 /> : <Camera />}</span>
      </button>
      <div><h2>{name}</h2><p>{completed} {FRONT_TEXT.text061}</p></div>
      <button type="button" className="profile-edit-button" onClick={openEditor} aria-label={FRONT_TEXT.text194} title={FRONT_TEXT.text194}><PencilLine /></button>
    </div>
    {notice && <p className={noticeError ? 'api-error' : 'api-success'}>{notice}</p>}
    {editing && <form className="profile-edit" onSubmit={saveProfile}>
      <div className="profile-edit-head"><strong>{FRONT_TEXT.text062}</strong><button type="button" onClick={() => setEditing(false)} aria-label={FRONT_TEXT.text195}><X /></button></div>
      <div className="profile-edit-grid">
        <label className="input-label">{FRONT_TEXT.text063}<input autoComplete="given-name" required value={firstName} onChange={(event) => setFirstName(event.target.value)} placeholder={FRONT_TEXT.text196} /></label>
        <label className="input-label">{FRONT_TEXT.text064}<input autoComplete="family-name" value={lastName} onChange={(event) => setLastName(event.target.value)} placeholder={FRONT_TEXT.text197} /></label>
        <label className="input-label">{FRONT_TEXT.text065}<input type="number" inputMode="decimal" min="0" max="300" step="0.1" value={height} onChange={(event) => setHeight(event.target.value)} placeholder="—" /></label>
        <label className="input-label">{FRONT_TEXT.text066}<input type="number" inputMode="decimal" min="0" max="500" step="0.1" value={weight} onChange={(event) => setWeight(event.target.value)} placeholder="—" /></label>
      </div>
      <div className="profile-edit-actions"><button type="button" onClick={() => setEditing(false)}>{FRONT_TEXT.text067}</button><button type="submit" disabled={updateProfile.isPending}>{updateProfile.isPending ? FRONT_TEXT.text156 : FRONT_TEXT.text198}</button></div>
    </form>}
     <div className="profile-stats"><div><strong>{profile?.height || '—'}</strong><span>{FRONT_TEXT.text068}</span></div><div><strong>{latestWeight || '—'}</strong><span>{FRONT_TEXT.text069}</span></div><div><strong>{profile?.level ? TRAINING_LEVEL_NAMES[profile.level] : '—'}</strong><span>{FRONT_TEXT.profileTrainingLevel}</span></div></div>
    <h3 className="content-title">{FRONT_TEXT.text071}{' '}<button onClick={() => navigate('progress')}>{FRONT_TEXT.text072}</button></h3>
     <div className="mini-chart"><div className="chart-head"><span>{FRONT_TEXT.text073}</span><strong className={weightDelta > 0 ? 'weight-increase' : ''}>{weightDelta < 0 ? '−' : weightDelta > 0 ? '+' : ''}{Math.abs(weightDelta).toFixed(1)} {FRONT_TEXT.text102}</strong></div><svg viewBox="0 0 320 90" preserveAspectRatio="none" role="img" aria-label={FRONT_TEXT.profileWeightChartLabel}><path d={weightCurve || 'M 0 45 Q 160 45 320 45'} />{weightChartPoints.map((point, index) => <circle key={chartWeightValues[index].id} cx={point.x} cy={point.y} r="2" />)}</svg><div className="chart-labels">{weightMonthLabels.map((month, index) => <span key={`${month}-${index}`}>{month}</span>)}</div></div>
    <h3 className="content-title">{FRONT_TEXT.text079}{' '}<button onClick={() => navigate('progress')}>{FRONT_TEXT.text072}</button></h3>
    {progress?.workouts.slice(0, 5).map((workout) => <div className="history-row" key={workout.id}><div><Dumbbell /></div><span><strong>{workout.title}</strong><small>{workout.completedAt ? new Date(workout.completedAt).toLocaleDateString('ru-RU') : FRONT_TEXT.text199}</small></span><b>{workout.duration ? FRONT_TEXT.workoutMinutes(workout.duration) : <Check />}</b></div>)}
    {!progress?.workouts.length && !error && <p className="intro">{FRONT_TEXT.text080}</p>}
  </main></>
}
