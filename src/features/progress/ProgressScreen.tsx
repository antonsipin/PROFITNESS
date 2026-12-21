
import { AppHeader } from '../../components/AppHeader/AppHeader'
import { HeroStrip } from '../../components/HeroStrip/HeroStrip'
import { RestrictedOverlay } from '../../components/RestrictedOverlay/RestrictedOverlay'
import './ProgressScreen.module.scss'



import { FRONT_TEXT } from '../../text.constants'


import { useProgress } from '../../api/hooks'
import { ACTIVE_WORKOUT_STORAGE_KEY, PROGRESS_PERIODS, type ProgressPeriod } from '../../constants'
import { useState } from 'react'
import { usePedometer } from './usePedometer'
import { createWorkoutCaloriesDonutGradient, createWorkoutDonutGradient, createWorkoutPeriodBuckets, estimateWalkingCalories, estimateWorkoutCalories, sumStepsInRange, sumWorkoutCalories, sumWorkoutMinutes } from './workout-chart.utils'




import { Activity, Clock3, Flame, Footprints } from 'lucide-react'


export function ProgressScreen({ onMenu, onBack, authenticated, onLogin }: { onMenu: () => void; onBack: () => void; authenticated: boolean; onLogin: () => void }) {
  const { data: progress, isLoading, error } = useProgress(authenticated)
  const [weightPeriod, setWeightPeriod] = useState<ProgressPeriod>('day')
  const [intakeMode, setIntakeMode] = useState<'auto' | 'manual'>(() => localStorage.getItem('profitness-calorie-intake-mode') === 'manual' ? 'manual' : 'auto')
  const [manualIntake, setManualIntake] = useState(() => {
    const saved = Number(localStorage.getItem('profitness-manual-calorie-intake'))
    return Number.isFinite(saved) && saved > 0 ? saved : 2000
  })
  const [workoutPeriod, setWorkoutPeriod] = useState<ProgressPeriod>('day')
  const [caloriePeriod, setCaloriePeriod] = useState<ProgressPeriod>('day')
  const pedometer = usePedometer()
  const activeWorkout = (() => {
    try {
      const stored = localStorage.getItem(ACTIVE_WORKOUT_STORAGE_KEY)
      if (!stored) return null
      const value = JSON.parse(stored) as { id?: string; title?: string; elapsedSeconds?: number; updatedAt?: number; running?: boolean }
      if (!value.id || !value.title || !Number.isFinite(value.elapsedSeconds)) return null
      const elapsedSeconds = Math.max(0, value.elapsedSeconds ?? 0) + (value.running && value.updatedAt ? Math.max(0, (Date.now() - value.updatedAt) / 1000) : 0)
      return { id: `active-${value.id}`, title: value.title, duration: elapsedSeconds / 60, calories: estimateWorkoutCalories(elapsedSeconds / 60, progress?.currentWeight ?? 70), completedAt: new Date().toISOString() }
    } catch { return null }
  })()
  const [stepGoal, setStepGoal] = useState(() => {
    const saved = Number(localStorage.getItem('profitness-step-goal'))
    return Number.isFinite(saved) && saved >= 500 ? saved : 4000
  })
  const setAndSaveStepGoal = (value: number) => {
    const next = Math.max(500, Math.min(100000, Math.round(value / 100) * 100))
    setStepGoal(next)
    localStorage.setItem('profitness-step-goal', String(next))
  }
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
    const bucketWorkouts = [...(progress?.workouts ?? []), ...(activeWorkout ? [activeWorkout] : [])].filter((workout) => {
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
    const workoutBurn = bucketWorkouts.reduce((total, workout) => total + estimateWorkoutCalories(workout.duration, progress?.currentWeight ?? 70), 0)
    const stepBurn = estimateWalkingCalories(sumStepsInRange(pedometer.history, start, end), progress?.currentWeight ?? 70)
    return { start, end, label, calories: workoutBurn + stepBurn, workoutCount: bucketWorkouts.length, weight: bucketWeights.at(-1)?.weight ?? null }
  })
  const stepBuckets = Array.from({ length: bucketCount }, (_, index) => {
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
    const total = Object.entries(pedometer.history).reduce((sum, [key, count]) => {
      const [year, month, day] = key.split('-').map(Number)
      const date = new Date(year, month - 1, day)
      return date >= start && date <= end ? sum + count : sum
    }, 0)
    return { start, label: weightBuckets[index]?.label ?? '', total }
  })
  const maxSteps = Math.max(1, ...stepBuckets.map((bucket) => bucket.total))
  const workoutItems = [...(progress?.workouts ?? []), ...(activeWorkout ? [activeWorkout] : [])]
  const calorieItems = [...(progress?.workouts ?? []).map((workout) => ({ ...workout, calories: estimateWorkoutCalories(workout.duration, progress?.currentWeight ?? 70) })), ...(activeWorkout ? [activeWorkout] : [])]
  const workoutBuckets = createWorkoutPeriodBuckets(workoutItems, workoutPeriod)
  const calorieBuckets = createWorkoutPeriodBuckets(calorieItems, caloriePeriod)
  const selectedWorkoutItems = workoutBuckets.flatMap((bucket) => bucket.items).sort((a, b) => new Date(b.completedAt!).getTime() - new Date(a.completedAt!).getTime())
  const workoutMinutes = sumWorkoutMinutes(selectedWorkoutItems)
  const selectedCalorieWorkouts = calorieBuckets.flatMap((bucket) => bucket.items).sort((a, b) => new Date(b.completedAt!).getTime() - new Date(a.completedAt!).getTime())
  const periodWorkoutCalories = sumWorkoutCalories(selectedCalorieWorkouts)
  const caloriePeriodEnd = new Date()
  caloriePeriodEnd.setHours(23, 59, 59, 999)
  const periodStepCalories = estimateWalkingCalories(sumStepsInRange(pedometer.history, calorieBuckets[0]?.start ?? new Date(), caloriePeriodEnd), progress?.currentWeight ?? 70)
  const periodCalories = periodWorkoutCalories + periodStepCalories
  const calorieChartBuckets = calorieBuckets.map((bucket) => {
    const end = new Date(bucket.start)
    if (caloriePeriod === 'week' || caloriePeriod === 'month') end.setHours(23, 59, 59, 999)
    else if (caloriePeriod === 'halfYear' || caloriePeriod === 'year') { end.setMonth(end.getMonth() + 1, 0); end.setHours(23, 59, 59, 999) }
    const stepCalories = estimateWalkingCalories(sumStepsInRange(pedometer.history, bucket.start, end), progress?.currentWeight ?? 70)
    return { ...bucket, calories: bucket.calories + stepCalories }
  })
  const maxCaloriesByDate = Math.max(1, ...calorieChartBuckets.map((bucket) => bucket.calories))
  const maxWorkoutBucket = Math.max(1, ...workoutBuckets.map((bucket) => bucket.minutes))
  const workoutDonut = createWorkoutDonutGradient(todayWorkouts)
  const calorieDonut = createWorkoutCaloriesDonutGradient([...selectedCalorieWorkouts, ...(periodStepCalories > 0 ? [{ id: 'steps', title: FRONT_TEXT.stepsCaloriesLabel, duration: 0, calories: periodStepCalories, completedAt: null }] : [])])
  const measuredWeights = weightBuckets.flatMap((bucket) => bucket.weight === null ? [] : [bucket.weight])
  const dailyIntake = intakeMode === 'auto' ? 2000 : manualIntake
  const periodFirstWeight = progress?.currentWeight ?? measuredWeights[0] ?? null
  const recentCutoff = new Date()
  recentCutoff.setDate(recentCutoff.getDate() - 30)
  const recentWorkoutDays = new Set((progress?.workouts ?? []).filter((workout) => workout.completedAt && new Date(workout.completedAt) >= recentCutoff).map((workout) => new Date(workout.completedAt!).toDateString()))
  const regularlyTraining = recentWorkoutDays.size >= 12
  let projectedWeight = periodFirstWeight ?? 0
  const projectedWeightValues = weightBuckets.map((bucket) => {
    const days = weightPeriod === 'halfYear' || weightPeriod === 'year' ? new Date(bucket.start.getFullYear(), bucket.start.getMonth() + 1, 0).getDate() : 1
    let change = 2 * days / 365 + (dailyIntake - 2000) * days / 7700 - bucket.calories / 7700
    if (regularlyTraining) change = Math.max(-2 * days / 365, Math.min(-1 * days / 365, change))
    else change = Math.min(2 * days / 365, change)
    projectedWeight += change
    return projectedWeight
  })
  const currentProjectedWeight = projectedWeightValues.at(-1) ?? periodFirstWeight
  const weightDirection = periodFirstWeight === null || currentProjectedWeight === null ? 'neutral' : currentProjectedWeight < periodFirstWeight ? 'down' : currentProjectedWeight > periodFirstWeight ? 'up' : 'neutral'
  const weightChange = currentProjectedWeight === null || periodFirstWeight === null ? 0 : Math.abs(currentProjectedWeight - periodFirstWeight)
  const weightChangeText = weightDirection === 'down'
    ? FRONT_TEXT.weightChangeDown(weightChange.toFixed(2))
    : weightDirection === 'up'
      ? FRONT_TEXT.weightChangeUp(weightChange.toFixed(2))
      : FRONT_TEXT.weightChangeNone
  const weightsForScale = [...measuredWeights, ...(periodFirstWeight === null ? [] : [periodFirstWeight]), ...projectedWeightValues]
  const minWeight = weightsForScale.length ? Math.min(...weightsForScale) : 0
  const maxWeight = weightsForScale.length ? Math.max(...weightsForScale) : 1
  const weightRange = Math.max(0.01, maxWeight - minWeight)
  const chartWidth = 300
  const chartTop = 12
  const chartBottom = 112
  const chartMinWeight = Math.floor((minWeight - 0.05) * 10) / 10
  const chartMaxWeight = Math.ceil((maxWeight + 0.05) * 10) / 10
  const chartWeightRange = Math.max(0.1, chartMaxWeight - chartMinWeight)
  const weightToY = (weight: number) => chartTop + (chartMaxWeight - weight) / chartWeightRange * (chartBottom - chartTop)
  const weightTicks = Array.from({ length: 4 }, (_, index) => chartMaxWeight - chartWeightRange * index / 3)
  const projectedWeightPoints = projectedWeightValues.map((weight, index) => {
    const y = weightToY(weight)
    return `${40 + (index + 0.5) * chartWidth / bucketCount},${Math.max(chartTop, Math.min(chartBottom, y))}`
  })
  const displayedWeight = (progress?.currentWeight ?? currentProjectedWeight ?? 0).toFixed(2)
  const weightPoints = weightBuckets.flatMap((bucket, index) => bucket.weight === null ? [] : [`${40 + (index + 0.5) * chartWidth / bucketCount},${weightToY(bucket.weight)}`])
  return <><AppHeader title={FRONT_TEXT.text071} onMenu={onMenu} onBack={onBack} /><HeroStrip eyebrow={FRONT_TEXT.text218} title={FRONT_TEXT.text219} /><main className={`page-content progress-dashboard ${authenticated ? '' : 'restricted-screen'}`}><div className={authenticated ? '' : 'restricted-content'}>
    {(isLoading || error) && <p className={error ? 'api-error' : 'intro'}>{isLoading ? FRONT_TEXT.text220 : FRONT_TEXT.text221}</p>}
    {progress && <p className="api-status connected progress-summary">{FRONT_TEXT.text099}{' '}{progress.completed} {FRONT_TEXT.text100}{' '}{progress.totalMinutes}</p>}
    <div className="dashboard-top"><section className={`weight-card weight-card-${weightDirection}`}><div className="weight-card-heading"><span><Activity /> {FRONT_TEXT.text073}</span><select aria-label={FRONT_TEXT.text073} value={weightPeriod} onChange={(event) => setWeightPeriod(event.target.value as ProgressPeriod)}>{PROGRESS_PERIODS.map(({ value, labelKey }) => <option key={value} value={value}>{FRONT_TEXT[labelKey]}</option>)}</select></div><strong>{progress?.currentWeight || '—'} <small>{FRONT_TEXT.text102}</small></strong><div className={`weight-change-label weight-change-${weightDirection}`}>{weightChangeText}</div><div className="weight-encouragement">{FRONT_TEXT[weightDirection === 'down' ? 'weightEncouragementDown' : weightDirection === 'up' ? 'weightEncouragementUp' : 'weightEncouragementNeutral']}</div><div className="weight-intake-controls"><label>{FRONT_TEXT.caloriesReceived}<select value={intakeMode} onChange={(event) => { const mode = event.target.value as 'auto' | 'manual'; setIntakeMode(mode); localStorage.setItem('profitness-calorie-intake-mode', mode) }}><option value="auto">{FRONT_TEXT.caloriesAuto}</option><option value="manual">{FRONT_TEXT.caloriesManual}</option></select></label>{intakeMode === 'manual' ? <input aria-label={FRONT_TEXT.caloriesReceived} type="number" min="0" max="10000" value={manualIntake} onChange={(event) => { const value = Math.max(0, Number(event.target.value)); setManualIntake(value); localStorage.setItem('profitness-manual-calorie-intake', String(value)) }} /> : <small>{dailyIntake} {FRONT_TEXT.progressCaloriesUnit} / {FRONT_TEXT.caloriesDaily}</small>}</div><div className="weight-chart-wrap"><svg className="weight-chart" viewBox={`0 0 ${chartWidth + 40} 150`} preserveAspectRatio="none" role="img" aria-label={FRONT_TEXT.weightBalanceChartLabel}>{weightTicks.map((tick, index) => { const y = chartTop + index * (chartBottom - chartTop) / 3; return <g key={index}><line x1="38" y1={y} x2={chartWidth + 40} y2={y} /><text className="weight-axis-label" x="34" y={y + 3} textAnchor="end">{tick.toFixed(1)} {FRONT_TEXT.text102}</text></g> })}<polyline className="weight-prediction-line" points={projectedWeightPoints.join(' ')} /><polyline points={weightPoints.join(' ')} />{weightBuckets.map((bucket, index) => { const x = 40 + (index + 0.5) * chartWidth / bucketCount; const projectedY = weightToY(projectedWeightValues[index]); return <g key={bucket.start.toISOString()}><text x={x} y="133" textAnchor="middle">{bucket.label}</text>{weightPeriod === 'day' ? <><rect className="weight-projected-bar" x={x - 5} y={projectedY} width="10" height={Math.max(2, chartBottom - projectedY)} rx="2"><title>{FRONT_TEXT.progressWeightProjectedPoint(projectedWeightValues[index].toFixed(2), bucket.label)}</title></rect>{bucket.weight !== null && <rect className="weight-measured-bar" x={x + 3} y={weightToY(bucket.weight)} width="10" height={Math.max(2, chartBottom - weightToY(bucket.weight))} rx="2"><title>{FRONT_TEXT.progressWeightMeasuredPoint(bucket.weight.toFixed(2), bucket.label)}</title></rect>}</> : <><circle className="weight-projected-dot" cx={x} cy={projectedY} r="3.5"><title>{FRONT_TEXT.progressWeightProjectedPoint(projectedWeightValues[index].toFixed(2), bucket.label)}</title></circle>{bucket.weight !== null && <circle cx={x} cy={weightToY(bucket.weight)} r="3"><title>{FRONT_TEXT.progressWeightMeasuredPoint(bucket.weight.toFixed(2), bucket.label)}</title></circle>}</>}</g> })}</svg></div><div className="weight-chart-legend"><span><i className="weight-legend-line" />{FRONT_TEXT.progressWeightMeasuredLegend}</span><span><i className="weight-legend-projection" />{FRONT_TEXT.progressWeightProjectedLegend}</span></div>{!progress?.weightEntries?.length && <small className="weight-chart-empty">{FRONT_TEXT.progressNoWeightHistory}</small>}</section><section className={`steps-card ${weightPeriod === 'day' ? '' : 'steps-chart-card'}`}><div className="steps-heading"><span><Footprints /> {FRONT_TEXT.text103}</span><select aria-label={FRONT_TEXT.stepsPeriodLabel} value={weightPeriod} onChange={(event) => setWeightPeriod(event.target.value as ProgressPeriod)}>{PROGRESS_PERIODS.map(({ value, labelKey }) => <option key={value} value={value}>{FRONT_TEXT[labelKey]}</option>)}</select></div><small className="steps-today">{pedometer.steps.toLocaleString('ru-RU')} {FRONT_TEXT.text104StepsUnit}</small>{weightPeriod === 'day' ? <><div className="step-ring" style={{ background: `conic-gradient(#b6fa00 0 ${Math.min(100, pedometer.steps / stepGoal * 100)}%, #48484d ${Math.min(100, pedometer.steps / stepGoal * 100)}% 100%)` }}><strong>{pedometer.steps.toLocaleString('ru-RU')}<small>/ {stepGoal.toLocaleString('ru-RU')}</small></strong></div><label className="steps-goal">{FRONT_TEXT.stepsGoalLabel}<input aria-label={FRONT_TEXT.stepsGoalInputLabel} type="number" min="500" max="100000" step="100" value={stepGoal} onChange={(event) => setAndSaveStepGoal(Number(event.target.value) || 500)} /><small>{FRONT_TEXT.stepsGoalUnit}</small></label></> : <div className="steps-chart-wrap"><div className="steps-chart-scroll"><svg className="steps-chart" style={{ width: `${Math.max(300, bucketCount * 28)}px` }} viewBox={`0 0 ${Math.max(300, bucketCount * 28)} 120`} role="img" aria-label={FRONT_TEXT.stepsChartLabel}><line x1="0" y1="88" x2={Math.max(300, bucketCount * 28)} y2="88" />{stepBuckets.map((bucket, index) => { const width = Math.max(300, bucketCount * 28); const x = (index + 0.5) * width / bucketCount; const height = bucket.total ? Math.max(2, bucket.total / maxSteps * 68) : 0; return <g key={bucket.start.toISOString()}><rect x={x - 6} y={88 - height} width="12" height={height} rx="3" /><text x={x} y="108" textAnchor="middle">{bucket.label}</text></g> })}</svg></div>{!stepBuckets.some((bucket) => bucket.total > 0) && <small className="steps-chart-empty">{FRONT_TEXT.stepsChartEmpty}</small>}</div>}<button type="button" className="steps-toggle" onClick={() => pedometer.tracking ? pedometer.stop() : void pedometer.start()}>{pedometer.tracking ? FRONT_TEXT.stepsStop : FRONT_TEXT.stepsStart}</button>{!pedometer.available && <small className="steps-unavailable">{FRONT_TEXT.stepsUnavailable}</small>}{pedometer.tracking && <small className="steps-tracking">{FRONT_TEXT.stepsTracking}</small>}</section></div>
    <section className="bar-card workout-history-card"><div className="workout-card-heading"><span><Clock3 /> {FRONT_TEXT.text106}</span><select aria-label={FRONT_TEXT.workoutPeriodLabel} value={workoutPeriod} onChange={(event) => setWorkoutPeriod(event.target.value as ProgressPeriod)}>{PROGRESS_PERIODS.map(({ value, labelKey }) => <option key={value} value={value}>{FRONT_TEXT[labelKey]}</option>)}</select></div><b className="workout-total">{workoutMinutes} {FRONT_TEXT.text107}</b>{workoutPeriod === 'day' ? todayWorkouts.length ? <><div className="workout-donut-row"><div className="workout-donut" style={{ background: `conic-gradient(${workoutDonut || '#48484d 0 100%'})` }}><strong>{workoutMinutes}<small>{FRONT_TEXT.text107}</small></strong></div><div className="workout-donut-legend">{todayWorkouts.map((workout, index) => <span key={workout.id}><i style={{ background: ['#3184ff', '#b6fa00', '#ff5b13', '#b34bff', '#ff4c78', '#21c7a8'][index % 6] }} /><b>{workout.title}</b><small>{workout.duration} {FRONT_TEXT.text107}</small></span>)}</div></div><div className="workout-period-list">{todayWorkouts.map((workout) => <div key={workout.id}><span><i className="completed-dot" />{workout.title}</span><b>{workout.duration} {FRONT_TEXT.text107}</b><small>{FRONT_TEXT.workoutCompleted}</small></div>)}</div></> : <p className="progress-workout-empty">{FRONT_TEXT.progressNoWorkoutsToday}</p> : <><div className="workout-horizontal-chart"><div className="workout-horizontal-scroll"><div className="workout-horizontal-columns">{workoutBuckets.map((bucket) => <div className="workout-horizontal-column" key={bucket.start.toISOString()}><div className="workout-horizontal-bar"><i style={{ height: `${bucket.minutes ? Math.max(3, bucket.minutes / maxWorkoutBucket * 92) : 0}px` }} /></div><small>{bucket.label}</small></div>)}</div></div></div><div className="workout-period-list">{selectedWorkoutItems.length ? selectedWorkoutItems.map((workout) => <div key={workout.id}><span><i className="completed-dot" />{workout.title}</span><b>{workout.duration} {FRONT_TEXT.text107}</b><small>{FRONT_TEXT.workoutCompleted} · {new Date(workout.completedAt!).toLocaleDateString('ru-RU')}</small></div>) : <p className="progress-workout-empty">{FRONT_TEXT.progressNoWorkoutsToday}</p>}</div></>}</section>
    <section className="bar-card workout-history-card calorie-history-card"><div className="workout-card-heading"><span><Flame /> {FRONT_TEXT.text109}</span><select aria-label={FRONT_TEXT.caloriePeriodLabel} value={caloriePeriod} onChange={(event) => setCaloriePeriod(event.target.value as ProgressPeriod)}>{PROGRESS_PERIODS.map(({ value, labelKey }) => <option key={value} value={value}>{FRONT_TEXT[labelKey]}</option>)}</select></div><b className="workout-total">{periodCalories} {FRONT_TEXT.progressCaloriesUnit}</b>{caloriePeriod === 'day' ? selectedCalorieWorkouts.length || periodStepCalories ? <><div className="workout-donut-row"><div className="workout-donut calorie-donut" style={{ background: `conic-gradient(${calorieDonut || '#48484d 0 100%'})` }}><strong>{periodCalories}<small>{FRONT_TEXT.progressCaloriesUnit}</small></strong></div><div className="workout-donut-legend">{selectedCalorieWorkouts.map((workout, index) => <span key={workout.id}><i style={{ background: ['#ff5b13', '#3184ff', '#b6fa00', '#b34bff', '#ff4c78', '#21c7a8'][index % 6] }} /><b>{workout.title}</b><small>{workout.calories} {FRONT_TEXT.progressCaloriesUnit}</small></span>)}{periodStepCalories > 0 && <span><i style={{ background: '#21c7a8' }} /><b>{FRONT_TEXT.stepsCaloriesLabel}</b><small>{periodStepCalories} {FRONT_TEXT.progressCaloriesUnit}</small></span>}</div></div><div className="workout-period-list">{selectedCalorieWorkouts.map((workout) => <div key={workout.id}><span><i className="completed-dot calorie-dot" />{workout.title}</span><b>{workout.calories} {FRONT_TEXT.progressCaloriesUnit}</b><small>{FRONT_TEXT.workoutCompleted}</small></div>)}{periodStepCalories > 0 && <div><span><i className="completed-dot calorie-dot" />{FRONT_TEXT.stepsCaloriesLabel}</span><b>{periodStepCalories} {FRONT_TEXT.progressCaloriesUnit}</b><small>{pedometer.steps.toLocaleString('ru-RU')} {FRONT_TEXT.text104StepsUnit}</small></div>}</div></> : <p className="progress-workout-empty">{FRONT_TEXT.progressNoWorkoutsToday}</p> : <><div className="calorie-chart"><div className="calorie-chart-y-label">{FRONT_TEXT.calorieAxisLabel}</div><div className="workout-horizontal-scroll"><div className="calorie-chart-columns">{calorieChartBuckets.map((bucket) => <div className="calorie-chart-column" key={bucket.start.toISOString()}><div className="calorie-chart-bar"><i style={{ height: `${bucket.calories ? Math.max(3, bucket.calories / maxCaloriesByDate * 92) : 0}px` }} /></div><small>{bucket.label}</small></div>)}</div></div></div><div className="workout-period-list">{selectedCalorieWorkouts.length ? selectedCalorieWorkouts.map((workout) => <div key={workout.id}><span><i className="completed-dot calorie-dot" />{workout.title}</span><b>{workout.calories} {FRONT_TEXT.progressCaloriesUnit}</b><small>{FRONT_TEXT.workoutCompleted} · {new Date(workout.completedAt!).toLocaleDateString('ru-RU')}</small></div>) : <p className="progress-workout-empty">{FRONT_TEXT.progressNoWorkoutsToday}</p>}</div></>}</section>
  </div>{!authenticated && <RestrictedOverlay onLogin={onLogin} />}</main></>
}
