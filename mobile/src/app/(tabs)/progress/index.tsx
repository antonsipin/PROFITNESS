import { useCallback, useMemo, useState } from 'react'
import { Pressable, ScrollView, Text, View } from 'react-native'
import { router, useFocusEffect } from 'expo-router'
import { Lucide } from '@react-native-vector-icons/lucide'
import { HeroBanner } from '../../../components/ui/hero-banner/hero-banner'
import { Loading } from '../../../components/ui/loading/loading'
import { Page } from '../../../components/ui/page/page'
import { Title } from '../../../components/ui/title/title'
import { GUEST_HISTORY_PLACEHOLDERS, PROGRESS_PERIOD_OPTIONS } from '../../../constants'
import { useAuthenticated } from '../../../lib/use-authenticated'
import { usePedometer } from '../../../lib/use-pedometer'
import { useHealthSummary } from '../../../lib/use-health-summary'
import { createProgressBuckets, estimateWorkoutCalories, estimateWalkingCalories, getChartBarHeight, getStepGoalProgress, type ProgressPeriod, type ProgressWorkout, type WeightRecord } from '../../../lib/progress-utils'
import { request } from '../../../lib/api'
import { FRONT_ERRORS } from '../../../errors'
import { PROGRESS_GUEST_TEXT, PROGRESS_TEXT } from '../../../text.constants'
import { chartBarStyle, progressStyles as styles, stepRingStyle } from './index.styles'
import { GuestAccessOverlay } from '../../../components/guest-access/guest-access'

type Summary = { completed: number; totalMinutes: number; currentWeight: number; weightEntries?: WeightRecord[]; workouts: ProgressWorkout[] }
const EMPTY_WORKOUTS: ProgressWorkout[] = []
const EMPTY_WEIGHTS: WeightRecord[] = []

export default function ProgressScreen() {
  const authenticated = useAuthenticated()
  const [data, setData] = useState<Summary | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [weightPeriod, setWeightPeriod] = useState<ProgressPeriod>('month')
  const [workoutPeriod, setWorkoutPeriod] = useState<ProgressPeriod>('week')
  const [caloriePeriod, setCaloriePeriod] = useState<ProgressPeriod>('week')
  const [stepGoal, setStepGoal] = useState(4000)
  const pedometer = usePedometer()
  const health = useHealthSummary()

  useFocusEffect(useCallback(() => {
    let active = true
    if (!authenticated) {
      setData(null)
      setError('')
      setLoading(false)
      return () => { active = false }
    }
    setLoading(true)
    request<Summary>('/progress')
      .then((value) => { if (active) setData(value) })
      .catch((requestError: unknown) => { if (active) setError(requestError instanceof Error ? requestError.message : FRONT_ERRORS.progressLoad) })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [authenticated]))

  const workouts = data?.workouts ?? EMPTY_WORKOUTS
  const weights = data?.weightEntries ?? EMPTY_WEIGHTS
  const weightBuckets = useMemo(() => createProgressBuckets(workouts, weights, weightPeriod, PROGRESS_TEXT.today), [workouts, weights, weightPeriod])
  const workoutBuckets = useMemo(() => createProgressBuckets(workouts, [], workoutPeriod, PROGRESS_TEXT.today), [workouts, workoutPeriod])
  const calorieBuckets = useMemo(() => createProgressBuckets(workouts, [], caloriePeriod, PROGRESS_TEXT.today), [workouts, caloriePeriod])
  const maxWeight = Math.max(1, ...weightBuckets.map((bucket) => bucket.weight ?? 0))
  const maxMinutes = Math.max(1, ...workoutBuckets.map((bucket) => bucket.minutes))
  const maxCalories = Math.max(1, ...calorieBuckets.map((bucket) => bucket.calories))
  const selectedWorkouts = workoutBuckets.flatMap((bucket) => bucket.workouts).sort((first, second) => new Date(second.completedAt ?? 0).getTime() - new Date(first.completedAt ?? 0).getTime())
  const selectedCalorieWorkouts = calorieBuckets.flatMap((bucket) => bucket.workouts).sort((first, second) => new Date(second.completedAt ?? 0).getTime() - new Date(first.completedAt ?? 0).getTime())
  const stepsProgress = getStepGoalProgress(pedometer.steps, stepGoal)
  const caloriesWithSteps = calorieBuckets.reduce((total, bucket) => total + bucket.calories, 0) + (caloriePeriod === 'day' ? estimateWalkingCalories(pedometer.steps, data?.currentWeight) : 0)

  if (loading) return <Page><Loading message={PROGRESS_TEXT.loading} /></Page>

  return <Page><ScrollView contentContainerStyle={styles.scrollContent}>
    <View style={styles.titleWrap}><Title>{PROGRESS_GUEST_TEXT.title}</Title></View>
    <HeroBanner compact eyebrow={PROGRESS_GUEST_TEXT.heroEyebrow} title={PROGRESS_GUEST_TEXT.heroTitle} />
    {!authenticated ? <View style={styles.placeholder}>
      <View pointerEvents="none" style={styles.placeholderContent}>
        <Text style={styles.sectionHeading}>{PROGRESS_GUEST_TEXT.overall}</Text>
        <StatsCards completed="—" minutes="—" />
        <WeightCard weight="—" period={weightPeriod} onPeriodChange={setWeightPeriod} buckets={[]} maxWeight={1} />
        <Text style={styles.sectionHeading}>{PROGRESS_GUEST_TEXT.latest}</Text>
        {GUEST_HISTORY_PLACEHOLDERS.map((item) => <View key={item} style={styles.subCard}><Text style={styles.workoutName}>{PROGRESS_GUEST_TEXT.workoutPlaceholder}</Text><View style={chartBarStyle(7, '#3b3c41')} /></View>)}
      </View>
      <GuestAccessOverlay variant="restricted-panel" onLogin={() => router.push('/(tabs)/login')} />
    </View> : <View style={styles.content}>
      {error && !data && <Text style={styles.muted}>{error || PROGRESS_TEXT.loginHint}</Text>}
      {data && <>
        <View style={styles.card}>
          <Text style={styles.sectionHeading}>{PROGRESS_TEXT.overall}</Text>
          <StatsCards completed={String(data.completed)} minutes={String(data.totalMinutes)} />
          <WeightCard weight={data.currentWeight ? String(data.currentWeight) : '—'} period={weightPeriod} onPeriodChange={setWeightPeriod} buckets={weightBuckets} maxWeight={maxWeight} />
        </View>
        <View style={styles.card}>
          <View style={styles.cardHeading}><Lucide name="footprints" size={18} color="#b6fa00" /><Text style={styles.cardTitle}>{PROGRESS_TEXT.steps}</Text></View>
          <Text style={styles.muted}>{PROGRESS_TEXT.stepsToday}</Text>
          <View style={[styles.stepRing, stepRingStyle(stepsProgress)]}>
            <Text style={styles.stepValue}>{pedometer.steps.toLocaleString('ru-RU')}</Text>
            <Text style={styles.stepCaption}>/ {stepGoal.toLocaleString('ru-RU')}</Text>
          </View>
          <View style={styles.stepGoalRow}>
            <Text style={styles.muted}>{PROGRESS_TEXT.stepsGoal}</Text>
            <View style={styles.goalActions}>
              <Pressable accessibilityRole="button" accessibilityLabel={PROGRESS_TEXT.stepsGoal} onPress={() => setStepGoal((value) => Math.max(500, value - 500))} style={styles.goalButton}><Text style={styles.goalButtonText}>−</Text></Pressable>
              <Text style={styles.goalValue}>{stepGoal.toLocaleString('ru-RU')}</Text>
              <Pressable accessibilityRole="button" accessibilityLabel={PROGRESS_TEXT.stepsGoal} onPress={() => setStepGoal((value) => Math.min(100000, value + 500))} style={styles.goalButton}><Text style={styles.goalButtonText}>+</Text></Pressable>
            </View>
          </View>
          {pedometer.steps >= stepGoal && <Text style={styles.muted}>{PROGRESS_TEXT.stepsGoalReached}</Text>}
          {pedometer.checking && <Text style={styles.muted}>{PROGRESS_TEXT.stepsChecking}</Text>}
          {pedometer.source && <Text style={styles.muted}>{PROGRESS_TEXT.stepsSources[pedometer.source === 'health-connect' ? 'healthConnect' : pedometer.source === 'native-counter' ? 'nativeCounter' : pedometer.source === 'expo-pedometer' ? 'expoPedometer' : pedometer.source === 'estimated-accelerometer' ? 'estimatedAccelerometer' : 'healthkit']}</Text>}
          {pedometer.source === 'estimated-accelerometer' && <Text style={styles.muted}>{PROGRESS_TEXT.stepsEstimatedNote}</Text>}
          {!pedometer.source && pedometer.attempted && !pedometer.checking && pedometer.permissionGranted === false && <Text style={styles.muted}>{PROGRESS_TEXT.stepsSourceUnavailable}</Text>}
          <Pressable accessibilityRole="button" disabled={pedometer.checking} onPress={() => pedometer.tracking ? pedometer.stop() : void pedometer.start()} style={styles.actionButton}>
            <Text style={styles.actionButtonText}>{pedometer.checking ? PROGRESS_TEXT.stepsChecking : pedometer.tracking ? PROGRESS_TEXT.stepsStop : PROGRESS_TEXT.stepsStart}</Text>
          </Pressable>
          {pedometer.tracking && <Text style={styles.muted}>{pedometer.source === 'healthkit' || pedometer.source === 'health-connect' ? PROGRESS_TEXT.stepsTracking : PROGRESS_TEXT.stepsForegroundTracking}</Text>}
        </View>
        <ActivityCard title={PROGRESS_TEXT.workoutHistory} icon="clock" period={workoutPeriod} onPeriodChange={setWorkoutPeriod} buckets={workoutBuckets} maximum={maxMinutes} metric="minutes" items={selectedWorkouts} />
        <View style={styles.card}>
          <View style={styles.cardHeading}><Lucide name="heart-pulse" size={18} color="#ff5b76" /><Text style={styles.cardTitle}>{PROGRESS_TEXT.healthSection}</Text></View>
          <View style={styles.statsRow}>
            <HealthMetric label={PROGRESS_TEXT.heartRate} value={health.summary.heartRate === null ? '—' : String(health.summary.heartRate)} unit={health.summary.heartRate === null ? PROGRESS_TEXT.healthNoData : PROGRESS_TEXT.heartRateUnit} />
            <HealthMetric label={PROGRESS_TEXT.sleep} value={health.summary.sleepMinutes === null ? '—' : PROGRESS_TEXT.sleepHours(health.summary.sleepMinutes)} unit={health.summary.sleepMinutes === null ? PROGRESS_TEXT.healthNoData : ''} />
            <HealthMetric label={PROGRESS_TEXT.healthWorkouts} value={String(health.summary.workouts)} unit={PROGRESS_TEXT.completedUnit} />
          </View>
          {health.connected && health.summary.source && <Text style={styles.muted}>{PROGRESS_TEXT.healthSource[health.summary.source]}</Text>}
          {!health.connected && <Text style={styles.muted}>{PROGRESS_TEXT.healthNotConnected}</Text>}
          <Pressable accessibilityRole="button" disabled={health.loading} onPress={() => void (health.connected ? health.refresh() : health.connect())} style={styles.actionButton}>
            <Text style={styles.actionButtonText}>{health.loading ? PROGRESS_TEXT.healthLoading : health.connected ? PROGRESS_TEXT.healthRefresh : PROGRESS_TEXT.healthConnect}</Text>
          </Pressable>
        </View>
        <ActivityCard title={PROGRESS_TEXT.caloriesHistory} icon="flame" period={caloriePeriod} onPeriodChange={setCaloriePeriod} buckets={calorieBuckets} maximum={maxCalories} metric="calories" items={selectedCalorieWorkouts} totalOverride={caloriesWithSteps} />
      </>}
    </View>}
  </ScrollView></Page>
}

function HealthMetric({ label, value, unit }: { label: string; value: string; unit: string }) {
  return <View style={styles.statCard}><Text style={styles.statLabel}>{label}</Text><Text style={styles.statValue}>{value}</Text><Text style={styles.statUnit}>{unit}</Text></View>
}

function StatsCards({ completed, minutes }: { completed: string; minutes: string }) {
  return <View style={styles.statsRow}>
    <View style={styles.statCard}><Text style={styles.statLabel}>{PROGRESS_TEXT.workouts}</Text><Text style={styles.statValue}>{completed}</Text></View>
    <View style={styles.statCard}><Text style={styles.statLabel}>{PROGRESS_TEXT.minutes}</Text><Text style={styles.statValue}>{minutes}</Text></View>
  </View>
}

function WeightCard({ weight, period, onPeriodChange, buckets, maxWeight }: { weight: string; period: ProgressPeriod; onPeriodChange: (value: ProgressPeriod) => void; buckets: ReturnType<typeof createProgressBuckets>; maxWeight: number }) {
  return <View style={styles.subCard}>
    <View style={styles.cardHeading}><Lucide name="activity" size={18} color="#54c9f2" /><Text style={styles.cardTitle}>{PROGRESS_TEXT.weight} · {weight} {PROGRESS_TEXT.kgUnit}</Text></View>
    <PeriodPicker period={period} onChange={onPeriodChange} />
    {buckets.some((bucket) => bucket.weight !== null) ? <>
      <ScrollView horizontal showsHorizontalScrollIndicator={false}><View style={styles.chart}>{buckets.map((bucket) => <View key={bucket.key} style={styles.chartColumn}>
        <View style={styles.chartTrack}>{bucket.weight !== null && <View style={chartBarStyle(getChartBarHeight(bucket.weight, maxWeight), '#54c9f2')} />}</View>
        <Text style={styles.chartLabel} numberOfLines={1}>{bucket.label}</Text>
      </View>)}</View></ScrollView>
      <View style={styles.chartLegend}><View style={styles.legendDot} /><Text style={styles.legendText}>{PROGRESS_TEXT.measuredWeight}</Text></View>
    </> : <Text style={styles.empty}>{PROGRESS_TEXT.noWeightForPeriod}</Text>}
  </View>
}

function PeriodPicker({ period, onChange }: { period: ProgressPeriod; onChange: (value: ProgressPeriod) => void }) {
  return <View style={styles.periodRow}>{PROGRESS_PERIOD_OPTIONS.map((option) => <Pressable key={option.value} accessibilityRole="button" accessibilityState={{ selected: period === option.value }} onPress={() => onChange(option.value)} style={[styles.periodButton, period === option.value && styles.periodButtonActive]}>
    <Text style={[styles.periodText, period === option.value && styles.periodTextActive]}>{PROGRESS_TEXT.periods[option.labelKey]}</Text>
  </Pressable>)}</View>
}

function ActivityCard({ title, icon, period, onPeriodChange, buckets, maximum, metric, items, totalOverride }: { title: string; icon: 'clock' | 'flame'; period: ProgressPeriod; onPeriodChange: (value: ProgressPeriod) => void; buckets: ReturnType<typeof createProgressBuckets>; maximum: number; metric: 'minutes' | 'calories'; items: ProgressWorkout[]; totalOverride?: number }) {
  const total = totalOverride ?? buckets.reduce((sum, bucket) => sum + bucket[metric], 0)
  const shownItems = period === 'day' ? buckets.flatMap((bucket) => bucket.workouts) : items
  return <View style={styles.card}>
    <View style={styles.cardHeading}>{icon === 'clock' ? <Lucide name="clock-3" size={18} color="#b6fa00" /> : <Lucide name="flame" size={18} color="#ff5b13" />}<Text style={styles.cardTitle}>{title}</Text></View>
    <View style={styles.cardHeading}><Text style={styles.value}>{total.toLocaleString('ru-RU')}</Text><Text style={styles.unit}>{metric === 'minutes' ? PROGRESS_TEXT.minutesUnit : PROGRESS_TEXT.caloriesUnit}</Text></View>
    <PeriodPicker period={period} onChange={onPeriodChange} />
    <ScrollView horizontal showsHorizontalScrollIndicator={false}><View style={styles.chart}>{buckets.map((bucket) => <View key={bucket.key} style={styles.chartColumn}>
      <View style={styles.chartTrack}><View style={[styles.chartBar, metric === 'minutes' ? styles.workoutBar : styles.calorieBar, chartBarStyle(getChartBarHeight(bucket[metric], maximum), metric === 'minutes' ? '#b6fa00' : '#ff5b13')]} /></View>
      <Text style={styles.chartLabel} numberOfLines={1}>{bucket.label}</Text>
    </View>)}</View></ScrollView>
    {shownItems.length ? shownItems.slice(0, 8).map((workout) => <View key={workout.id} style={styles.workoutItem}>
      <View style={styles.workoutInfo}><Text style={styles.workoutName} numberOfLines={1}>{workout.title}</Text><Text style={styles.workoutMeta}>{workout.completedAt ? PROGRESS_TEXT.date(workout.completedAt) : PROGRESS_TEXT.completedUnit}</Text></View>
      <Text style={styles.workoutMetric}>{metric === 'minutes' ? workout.duration : estimateWorkoutCalories(workout.duration)} {metric === 'minutes' ? PROGRESS_TEXT.minutesUnit : PROGRESS_TEXT.caloriesUnit}</Text>
    </View>) : <Text style={styles.empty}>{PROGRESS_TEXT.noWorkoutsForPeriod}</Text>}
  </View>
}
