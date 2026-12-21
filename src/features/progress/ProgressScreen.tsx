
import { AppHeader } from '../../components/AppHeader/AppHeader'
import { HeroStrip } from '../../components/HeroStrip/HeroStrip'
import { RestrictedOverlay } from '../../components/RestrictedOverlay/RestrictedOverlay'
import './ProgressScreen.module.scss'



import { FRONT_TEXT } from '../../text.constants'


import { useProgress } from '../../api/hooks'
import { PROGRESS_PERIODS, type ProgressPeriod } from '../../constants'
import { useState } from 'react'




import { Activity, Clock3, Flame, Footprints } from 'lucide-react'


export function ProgressScreen({ onMenu, onBack, authenticated, onLogin }: { onMenu: () => void; onBack: () => void; authenticated: boolean; onLogin: () => void }) {
  const { data: progress, isLoading, error } = useProgress(authenticated)
  const [weightPeriod, setWeightPeriod] = useState<ProgressPeriod>('month')
  const today = new Date()
  const todayWorkouts = (progress?.workouts ?? [])
    .filter((workout) => {
      if (!workout.completedAt) return false
      const completedAt = new Date(workout.completedAt)
      return completedAt.getFullYear() === today.getFullYear()
        && completedAt.getMonth() === today.getMonth()
        && completedAt.getDate() === today.getDate()
    })
    .sort((first, second) => new Date(first.completedAt!).getTime() - new Date(second.completedAt!).getTime())
  const todayMinutes = todayWorkouts.reduce((total, workout) => total + Math.max(0, workout.duration || 0), 0)
  const todayCalories = todayWorkouts.reduce((total, workout) => total + Math.max(0, workout.calories || 0), 0)
  const longestWorkout = Math.max(1, ...todayWorkouts.map((workout) => Math.max(0, workout.duration || 0)))
  const highestWorkoutCalories = Math.max(1, ...todayWorkouts.map((workout) => Math.max(0, workout.calories || 0)))
  const periodEnd = new Date()
  periodEnd.setHours(23, 59, 59, 999)
  const periodStart = new Date()
  const bucketCount = weightPeriod === 'day' ? 1 : weightPeriod === 'week' ? 7 : weightPeriod === 'month' ? 30 : weightPeriod === 'halfYear' ? 6 : 12
  if (weightPeriod === 'week' || weightPeriod === 'month') periodStart.setDate(periodStart.getDate() - (bucketCount - 1))
  else if (weightPeriod === 'halfYear' || weightPeriod === 'year') {
    periodStart.setDate(1)
    periodStart.setMonth(periodStart.getMonth() - (bucketCount - 1))
  }
  periodStart.setHours(0, 0, 0, 0)
  const weightBuckets = Array.from({ length: bucketCount }, (_, index) => {
    const start = new Date(periodStart)
    const end = new Date(periodStart)
    if (weightPeriod === 'day') end.setHours(23, 59, 59, 999)
    else if (weightPeriod === 'week' || weightPeriod === 'month') {
      start.setDate(periodStart.getDate() + index)
      end.setTime(start.getTime())
      end.setHours(23, 59, 59, 999)
    } else {
      start.setMonth(periodStart.getMonth() + index)
      end.setMonth(start.getMonth() + 1, 0)
      end.setHours(23, 59, 59, 999)
    }
    const bucketWorkouts = (progress?.workouts ?? []).filter((workout) => {
      const date = workout.completedAt ? new Date(workout.completedAt) : null
      return date && date >= start && date <= end
    })
    const bucketWeights = (progress?.weightEntries ?? []).filter((entry) => {
      const date = new Date(entry.recordedAt)
      return date >= start && date <= end
    }).sort((a, b) => new Date(a.recordedAt).getTime() - new Date(b.recordedAt).getTime())
    const label = weightPeriod === 'day'
      ? FRONT_TEXT.progressPeriodDay
      : start.toLocaleDateString('ru-RU', weightPeriod === 'halfYear' || weightPeriod === 'year' ? { month: 'short' } : { day: 'numeric' })
    return { start, end, label, calories: bucketWorkouts.reduce((total, workout) => total + Math.max(0, workout.calories || 0), 0), weight: bucketWeights.at(-1)?.weight ?? null }
  })
  const maxPeriodCalories = Math.max(1, ...weightBuckets.map((bucket) => bucket.calories))
  const measuredWeights = weightBuckets.flatMap((bucket) => bucket.weight === null ? [] : [bucket.weight])
  const minWeight = measuredWeights.length ? Math.min(...measuredWeights) : 0
  const maxWeight = measuredWeights.length ? Math.max(...measuredWeights) : 1
  const weightRange = Math.max(1, maxWeight - minWeight)
  const chartWidth = 300
  const chartTop = 12
  const chartBottom = 112
  const weightPoints = weightBuckets.flatMap((bucket, index) => bucket.weight === null ? [] : [`${(index + 0.5) * chartWidth / bucketCount},${chartTop + (maxWeight - bucket.weight + weightRange * 0.1) / (weightRange * 1.2) * 50}`])
  return <><AppHeader title={FRONT_TEXT.text071} onMenu={onMenu} onBack={onBack} /><HeroStrip eyebrow={FRONT_TEXT.text218} title={FRONT_TEXT.text219} /><main className={`page-content progress-dashboard ${authenticated ? '' : 'restricted-screen'}`}><div className={authenticated ? '' : 'restricted-content'}>
    {(isLoading || error) && <p className={error ? 'api-error' : 'intro'}>{isLoading ? FRONT_TEXT.text220 : FRONT_TEXT.text221}</p>}
    {progress && <p className="api-status connected progress-summary">{FRONT_TEXT.text099}{' '}{progress.completed} {FRONT_TEXT.text100}{' '}{progress.totalMinutes}</p>}
    <div className="dashboard-top"><section className="weight-card"><div className="weight-card-heading"><span><Activity /> {FRONT_TEXT.text073}</span><select aria-label={FRONT_TEXT.text073} value={weightPeriod} onChange={(event) => setWeightPeriod(event.target.value as ProgressPeriod)}>{PROGRESS_PERIODS.map(({ value, labelKey }) => <option key={value} value={value}>{FRONT_TEXT[labelKey]}</option>)}</select></div><strong>{progress?.currentWeight || '—'} <small>{FRONT_TEXT.text102}</small></strong><div className="weight-chart-wrap"><svg className="weight-chart" viewBox={`0 0 ${chartWidth} 150`} preserveAspectRatio="none" role="img" aria-label={FRONT_TEXT.text073}><line x1="0" y1={chartBottom} x2={chartWidth} y2={chartBottom} /><polyline points={weightPoints.join(' ')} />{weightBuckets.map((bucket, index) => { const barHeight = bucket.calories ? (bucket.calories / maxPeriodCalories) * 58 : 0; const x = (index + 0.5) * chartWidth / bucketCount; return <g key={bucket.start.toISOString()}><rect className="weight-calorie-bar" x={x - Math.max(2, 18 / bucketCount)} y={chartBottom - barHeight} width={Math.max(4, 36 / bucketCount)} height={barHeight} rx="2" /><text x={x} y="133" textAnchor="middle">{bucket.label}</text>{bucket.weight !== null && <circle cx={x} cy={chartTop + (maxWeight - bucket.weight + weightRange * 0.1) / (weightRange * 1.2) * 50} r="2.5" />}</g> })}</svg></div><div className="weight-chart-legend"><span><i className="weight-legend-line" />{FRONT_TEXT.progressWeightTrendLegend}</span><span><i className="weight-legend-bar" />{FRONT_TEXT.progressWeightCaloriesLegend}</span></div>{!progress?.weightEntries?.length && <small className="weight-chart-empty">{FRONT_TEXT.progressNoWeightHistory}</small>}</section><section className="steps-card"><span><Footprints /> {FRONT_TEXT.text103}</span><div className="step-ring"><strong>{FRONT_TEXT.text104}<small>{FRONT_TEXT.text105}</small></strong></div></section></div>
    <section className="bar-card"><div><span><Clock3 /> {FRONT_TEXT.text106}</span><b>{todayMinutes} {FRONT_TEXT.text107}</b><small>{FRONT_TEXT.text108}</small></div>{todayWorkouts.length ? <div className="progress-workout-bars">{todayWorkouts.map((workout) => <div className="progress-workout-column" key={workout.id}><div className="progress-workout-bar-area"><i style={{ height: `${Math.max(6, (Math.max(0, workout.duration || 0) / longestWorkout) * 72)}px` }} /></div><span className="progress-workout-label" title={workout.title}>{workout.title}</span></div>)}</div> : <p className="progress-workout-empty">{FRONT_TEXT.progressNoWorkoutsToday}</p>}</section>
    <section className="bar-card"><div><span><Flame /> {FRONT_TEXT.text109}</span><b>{todayCalories} {FRONT_TEXT.progressCaloriesUnit}</b><small>{FRONT_TEXT.progressCaloriesToday}</small></div>{todayWorkouts.length ? <div className="progress-workout-bars progress-calorie-bars">{todayWorkouts.map((workout) => <div className="progress-workout-column" key={workout.id}><div className="progress-workout-bar-area"><i style={{ height: `${Math.max(6, (Math.max(0, workout.calories || 0) / highestWorkoutCalories) * 72)}px` }} /></div><span className="progress-workout-label" title={workout.title}>{workout.title}</span></div>)}</div> : <p className="progress-workout-empty">{FRONT_TEXT.progressNoWorkoutsToday}</p>}</section>
  </div>{!authenticated && <RestrictedOverlay onLogin={onLogin} />}</main></>
}
