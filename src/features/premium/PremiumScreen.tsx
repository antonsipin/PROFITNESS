import { useState } from 'react'
import { AppHeader } from '../../components/AppHeader/AppHeader'
import { HeroStrip } from '../../components/HeroStrip/HeroStrip'
import './PremiumScreen.module.scss'
import { Button } from '../../components/Button/Button'


import { FRONT_TEXT } from '../../text.constants'
import { FRONT_ERRORS } from '../../errors'

import { api, subscriptionApi } from '../../api/client'





import { Check, ChevronRight } from 'lucide-react'


export function PremiumScreen({ onMenu, onBack, onLogin, authenticated }: { onMenu: () => void; onBack: () => void; onLogin: () => void; authenticated: boolean }) {
  const [plan, setPlan] = useState('year')
  const [notice, setNotice] = useState('')
  const checkout = async () => {
    if (!authenticated) { setNotice(FRONT_TEXT.text210); return }
    try { const result = await subscriptionApi.checkout(plan as 'month' | 'quarter' | 'year'); setNotice(FRONT_TEXT.checkoutAccepted(result.checkoutUrl)) }
    catch (error) { setNotice(error instanceof Error ? error.message : FRONT_ERRORS.createOrder) }
  }
  return <><AppHeader title="PRO FITNESS PREMIUM" onMenu={onMenu} onBack={onBack} /><HeroStrip eyebrow={FRONT_TEXT.text211} title={FRONT_TEXT.text212} /><main className="page-content premium">
    <div className="benefits"><p><Check /> {FRONT_TEXT.text092}</p><p><Check /> {FRONT_TEXT.text093}</p><p><Check /> {FRONT_TEXT.text094}</p><p><Check /> {FRONT_TEXT.text095}</p></div>
    {[['month', FRONT_TEXT.text213, '1 900 ₽', ''], ['quarter', FRONT_TEXT.text214, '4 500 ₽', FRONT_TEXT.text215], ['year', FRONT_TEXT.text216, '7 200 ₽', FRONT_TEXT.text217]].map(([id, name, price, sub]) => <button key={id} className={plan === id ? 'plan selected' : 'plan'} onClick={() => setPlan(id)}>{id === 'year' && <em>{FRONT_TEXT.text096}</em>}<i>{plan === id && <Check />}</i><span><strong>{name}</strong><small>{sub}</small></span><b>{price}</b></button>)}
    {notice && <p className="api-error">{notice}</p>}{notice.includes(FRONT_TEXT.text155) && <button className="auth-inline" onClick={onLogin}>{FRONT_TEXT.text031}</button>}
    <Button onClick={checkout}>{FRONT_TEXT.text097}{' '}<ChevronRight /></Button><small className="terms">{FRONT_TEXT.text098}</small>
  </main></>
}
