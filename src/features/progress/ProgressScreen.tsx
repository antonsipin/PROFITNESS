
import { AppHeader } from '../../components/AppHeader/AppHeader'
import { HeroStrip } from '../../components/HeroStrip/HeroStrip'
import { RestrictedOverlay } from '../../components/RestrictedOverlay/RestrictedOverlay'
import './ProgressScreen.module.scss'



import { FRONT_TEXT } from '../../text.constants'


import { api } from '../../api/client'
import { useProgress } from '../../api/hooks'




import { Activity, Clock3, Flame, Footprints } from 'lucide-react'


export function ProgressScreen({ onMenu, onBack, authenticated, onLogin }: { onMenu: () => void; onBack: () => void; authenticated: boolean; onLogin: () => void }) {
  const { data: progress, isLoading, error } = useProgress(authenticated)
  return <><AppHeader title={FRONT_TEXT.text071} onMenu={onMenu} onBack={onBack} /><HeroStrip eyebrow={FRONT_TEXT.text218} title={FRONT_TEXT.text219} /><main className={`page-content progress-dashboard ${authenticated ? '' : 'restricted-screen'}`}><div className={authenticated ? '' : 'restricted-content'}>
    {(isLoading || error) && <p className={error ? 'api-error' : 'intro'}>{isLoading ? FRONT_TEXT.text220 : FRONT_TEXT.text221}</p>}
    {progress && <p className="api-status connected">{FRONT_TEXT.text099}{' '}{progress.completed} {FRONT_TEXT.text100}{' '}{progress.totalMinutes}</p>}
    <div className="dashboard-top"><section className="weight-card"><span><Activity /> {FRONT_TEXT.text073}</span><strong>{FRONT_TEXT.text101}{' '}<small>{FRONT_TEXT.text102}</small></strong><b>{FRONT_TEXT.text074}</b><svg viewBox="0 0 160 80" preserveAspectRatio="none"><path d="M0 10 C40 10 35 50 80 48 S130 55 160 78" /></svg></section><section className="steps-card"><span><Footprints /> {FRONT_TEXT.text103}</span><div className="step-ring"><strong>{FRONT_TEXT.text104}<small>{FRONT_TEXT.text105}</small></strong></div></section></div>
    <section className="bar-card"><div><span><Clock3 /> {FRONT_TEXT.text106}</span><b>{progress?.totalMinutes ?? 0} {FRONT_TEXT.text107}</b><small>{FRONT_TEXT.text108}</small></div><div className="bars blue">{[48, 28, 64, 32, 54, 68, 16].map((h, i) => <i key={i} style={{ height: h }} />)}</div></section>
    <section className="bar-card"><div><span><Flame /> {FRONT_TEXT.text109}</span><b>{FRONT_TEXT.text110}</b><small>{FRONT_TEXT.text111}</small></div><div className="bars orange">{[51, 29, 63, 27, 47, 64, 15].map((h, i) => <i key={i} style={{ height: h }} />)}</div></section>
  </div>{!authenticated && <RestrictedOverlay onLogin={onLogin} />}</main></>
}
