import { useEffect, useState, type FormEvent } from 'react'
import './LoginScreen.module.scss'



import { FRONT_TEXT } from '../../text.constants'
import { FRONT_ERRORS } from '../../errors'

import { authApi, api } from '../../api/client'


import { HERO_IMAGE } from '../../constants'


import { ArrowLeft, ChevronRight, Dumbbell, LockKeyhole, Mail, UserRound } from 'lucide-react'


export function LoginScreen({ onAuthenticated, onBack, initialError = '' }: { onAuthenticated: (response: Awaited<ReturnType<typeof authApi.login>>) => void; onBack: () => void; initialError?: string }) {
  const [registering, setRegistering] = useState(false)
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [username, setUsername] = useState('')
  const [phone, setPhone] = useState('')
  const [identifier, setIdentifier] = useState('')
  const [password, setPassword] = useState('')
  const [resetMode, setResetMode] = useState<'none' | 'request' | 'change'>(() => new URLSearchParams(window.location.search).has('resetToken') ? 'change' : 'none')
  const [resetEmail, setResetEmail] = useState('')
  const [resetToken] = useState(() => new URLSearchParams(window.location.search).get('resetToken') ?? '')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [resetNotice, setResetNotice] = useState('')
  const [error, setError] = useState(initialError)
  const [busy, setBusy] = useState(false)
  useEffect(() => { if (initialError) setError(initialError) }, [initialError])

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError('')
    setBusy(true)
    try {
      const response = registering
        ? await authApi.register(fullName, email, password, username, phone)
        : await authApi.login(identifier, password)
      api.setTokens(response)
      onAuthenticated(response)
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : FRONT_ERRORS.contactServer)
    } finally {
      setBusy(false)
    }
  }

  const submitResetRequest = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault(); setError(''); setResetNotice(''); setBusy(true)
    try { await authApi.requestPasswordReset(resetEmail); setResetNotice(FRONT_TEXT.text243) }
    catch (e) { setError(e instanceof Error ? e.message : FRONT_ERRORS.sendEmail) }
    finally { setBusy(false) }
  }
  const submitNewPassword = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault(); setError(''); setResetNotice('')
    if (newPassword.length < 8) { setError(FRONT_ERRORS.passwordTooShort); return }
    if (newPassword !== confirmPassword) { setError(FRONT_ERRORS.passwordsMismatch); return }
    setBusy(true)
    try {
      await authApi.resetPassword(resetToken, newPassword)
      window.history.replaceState(null, '', window.location.pathname)
      setResetMode('none'); setPassword(''); setResetNotice(FRONT_TEXT.text244)
    } catch (e) { setError(e instanceof Error ? e.message : FRONT_ERRORS.changePassword) }
    finally { setBusy(false) }
  }

  if (resetMode !== 'none') return <div className="login-screen"><div className="login-visual" style={{ backgroundImage: `linear-gradient(180deg, rgba(0,0,0,.1), #070708), url(${HERO_IMAGE})` }}><button type="button" className="auth-menu-button" aria-label={FRONT_TEXT.text245} onClick={onBack}><ArrowLeft /></button><div className="brand light"><Dumbbell /><span>{FRONT_TEXT.text001}</span></div><h1>{FRONT_TEXT.text013}<br />{FRONT_TEXT.text014}</h1></div><form className="login-form" onSubmit={resetMode === 'request' ? submitResetRequest : submitNewPassword}><h2>{resetMode === 'request' ? FRONT_TEXT.text246 : FRONT_TEXT.text247}</h2><p>{resetMode === 'request' ? FRONT_TEXT.text248 : FRONT_TEXT.text249}</p>{resetMode === 'request' ? <label><Mail /><input type="email" autoComplete="email" required value={resetEmail} onChange={(e) => setResetEmail(e.target.value)} placeholder="Email" /></label> : <><label><LockKeyhole /><input type="password" autoComplete="new-password" minLength={8} required value={newPassword} onChange={(e) => setNewPassword(e.target.value)} placeholder={FRONT_TEXT.text250} /></label><label><LockKeyhole /><input type="password" autoComplete="new-password" minLength={8} required value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} placeholder={FRONT_TEXT.text251} /></label></>}{error && <p role="alert" className="api-error">{error}</p>}{resetNotice && <p role="status" className="api-success">{resetNotice}</p>}<button type="submit" disabled={busy} className="primary-button">{busy ? FRONT_TEXT.text252 : resetMode === 'request' ? FRONT_TEXT.text253 : FRONT_TEXT.text254} <ChevronRight /></button><small><button type="button" className="auth-toggle" onClick={() => { setResetMode('none'); setError('') }}>{FRONT_TEXT.text120}</button></small></form></div>

  return <div className="login-screen"><div className="login-visual" style={{ backgroundImage: `linear-gradient(180deg, rgba(0,0,0,.1), #070708), url(${HERO_IMAGE})` }}><button type="button" className="auth-menu-button" aria-label={FRONT_TEXT.text245} onClick={onBack}><ArrowLeft /></button><div className="brand light"><Dumbbell /><span>{FRONT_TEXT.text001}</span></div><h1>{FRONT_TEXT.text013}<br />{FRONT_TEXT.text014}</h1></div><form className="login-form" onSubmit={submit}><h2>{registering ? FRONT_TEXT.text255 : FRONT_TEXT.text256}</h2><p>{registering ? FRONT_TEXT.text257 : FRONT_TEXT.text258}</p>{registering && <><label><UserRound /><input autoComplete="name" required value={fullName} onChange={(event) => setFullName(event.target.value)} placeholder={FRONT_TEXT.text259} /></label><label><UserRound /><input autoComplete="username" value={username} onChange={(event) => setUsername(event.target.value)} placeholder={FRONT_TEXT.text260} /></label><label><Mail /><input autoComplete="email" type="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder={FRONT_TEXT.text261} /></label><label><UserRound /><input autoComplete="tel" type="tel" value={phone} onChange={(event) => setPhone(event.target.value)} placeholder={FRONT_TEXT.text262} /></label></>}{!registering && <label><UserRound /><input autoComplete="username" type="text" required value={identifier} onChange={(event) => setIdentifier(event.target.value)} placeholder={FRONT_TEXT.text263} /></label>}<label><LockKeyhole /><input autoComplete={registering ? 'new-password' : 'current-password'} type="password" minLength={registering ? 8 : undefined} required value={password} onChange={(event) => setPassword(event.target.value)} placeholder={FRONT_TEXT.text264} /></label>{error && <p role="alert" className="api-error">{error}</p>}{resetNotice && <p role="status" className="api-success">{resetNotice}</p>}<button type="submit" disabled={busy} className="primary-button">{busy ? FRONT_TEXT.text252 : registering ? FRONT_TEXT.text265 : FRONT_TEXT.text256} <ChevronRight /></button><div className="divider"><span>{FRONT_TEXT.text121}</span></div><div className="socials"><button type="button" onClick={() => window.location.assign(authApi.oauthUrl('google'))}>{FRONT_TEXT.text122}</button><button type="button" onClick={() => window.location.assign(authApi.oauthUrl('vk'))}>{FRONT_TEXT.text123}</button><button type="button" onClick={() => window.location.assign(authApi.oauthUrl('yandex'))}>{FRONT_TEXT.text124}</button></div><small>{registering ? FRONT_TEXT.text125 : FRONT_TEXT.text126} <button type="button" className="auth-toggle" onClick={() => { setRegistering(!registering); setError('') }}>{registering ? FRONT_TEXT.text060 : FRONT_TEXT.text115}</button></small>{!registering && <small className="forgot-password">{FRONT_TEXT.text127}{' '}<button type="button" className="auth-toggle" onClick={() => { setResetMode('request'); setError(''); setResetNotice('') }}>{FRONT_TEXT.text128}</button></small>}</form></div>
}
