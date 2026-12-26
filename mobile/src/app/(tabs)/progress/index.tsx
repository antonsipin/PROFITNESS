import { Card } from '../../../components/ui/card/card'
import { HeroBanner } from '../../../components/ui/hero-banner/hero-banner'
import { Label } from '../../../components/ui/label/label'
import { Loading } from '../../../components/ui/loading/loading'
import { Page } from '../../../components/ui/page/page'
import { Title } from '../../../components/ui/title/title'
import { colors, GUEST_HISTORY_PLACEHOLDERS, GUEST_WEIGHT_CHART } from '../../../constants'
import { getExtractedStyle0, getExtractedStyle1, getExtractedStyle2, getExtractedStyle3, getExtractedStyle4, getExtractedStyle5, getExtractedStyle6, getExtractedStyle7, getExtractedStyle8, getExtractedStyle9, getExtractedStyle10, getExtractedStyle11, getExtractedStyle12, getExtractedStyle13, getExtractedStyle14, getExtractedStyle15, getExtractedStyle16, getExtractedStyle17, getExtractedStyle18, getExtractedStyle19, getExtractedStyle20, getExtractedStyle21, getExtractedStyle22, getExtractedStyle23, getExtractedStyle24, getExtractedStyle25, getExtractedStyle26, getExtractedStyle27, getExtractedStyle28, getExtractedStyle29, getExtractedStyle30, getExtractedStyle31 } from './index.styles'
import { useCallback, useState } from 'react'
import { router, useFocusEffect } from 'expo-router'
import { ScrollView, Text, View } from 'react-native'






import { loadingStyles } from '../../../components/ui/loading/loading.styles'

import { request } from '../../../lib/api'
import { GuestAccessOverlay } from '../../../components/guest-access/guest-access'
import { useAuthenticated } from '../../../lib/use-authenticated'
import { PROGRESS_GUEST_TEXT, PROGRESS_TEXT } from '../../../text.constants'
import { FRONT_ERRORS } from '../../../errors'
import { getMaximumWeight, getProgressBarHeight } from '../../../lib/workout-utils'

type Summary = { completed: number; totalMinutes: number; currentWeight: number; weightEntries?: { id: string; weight: number; recordedAt: string }[]; workouts: { id: string; title: string; duration: number; completedAt: string | null }[] }

export default function ProgressScreen() {
  const authenticated = useAuthenticated()
  const [data, setData] = useState<Summary | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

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

  if (loading) return <Page><Loading message={PROGRESS_TEXT.loading} /></Page>

  return <Page><ScrollView contentContainerStyle={{ paddingBottom: 24 }}>
    <View style={getExtractedStyle0(14, 10)}><Title>{PROGRESS_GUEST_TEXT.title}</Title></View>
    <HeroBanner compact eyebrow={PROGRESS_GUEST_TEXT.heroEyebrow} title={PROGRESS_GUEST_TEXT.heroTitle} />
    {!authenticated ? <View style={getExtractedStyle1('relative', 520, 14, 14, 18, '#17181b', 'hidden')}>
      <View pointerEvents="none" style={getExtractedStyle2(0.38)}>
        <Text style={getExtractedStyle3(colors.red, 11, 12)}>{PROGRESS_GUEST_TEXT.overall}</Text>
        <StatsCards completed="—" minutes="—" />
        <WeightChartPlaceholder />
        <Text style={getExtractedStyle4('#aaa', 10, '800', 1, 15, 8)}>{PROGRESS_GUEST_TEXT.latest}</Text>
        {GUEST_HISTORY_PLACEHOLDERS.map((item) => <View key={item} style={getExtractedStyle5(62, 'center', 12, 8, 1, '#343539', '#222329')}><Text style={getExtractedStyle6('#fff', 12, '800')}>{PROGRESS_GUEST_TEXT.workoutPlaceholder}</Text><View style={getExtractedStyle7('55%', 7, 8, '#3b3c41')} /></View>)}
      </View>
      <GuestAccessOverlay variant="restricted-panel" onLogin={() => router.push('/(tabs)/login')} />
    </View> : <View style={getExtractedStyle8(14)}>
      {data ? <>
        <View style={getExtractedStyle9('#17181b', 22, 14, 12)}>
          <Text style={getExtractedStyle10(colors.red, 11, 12)}>{PROGRESS_TEXT.overall}</Text>
          <StatsCards completed={String(data.completed)} minutes={String(data.totalMinutes)} />
          <View style={getExtractedStyle11('#2a2b30', 13, 8)}>
            <Text style={getExtractedStyle12('#fff', 16, '800')}>{PROGRESS_TEXT.weight} · {data.currentWeight || '—'} {PROGRESS_TEXT.kgUnit}</Text>
            {data.weightEntries?.length ? <MeasuredWeightChart entries={data.weightEntries} /> : <Text style={getExtractedStyle13('#aaa', 11, 10)}>{PROGRESS_TEXT.noWeightHistory}</Text>}
          </View>
        </View>
        <Label>{PROGRESS_TEXT.latest}</Label>
        {data.workouts?.map((workout) => <Card key={workout.id}>
          <Text style={[loadingStyles.body, getExtractedStyle14('#fff', '800')]}>{workout.title}</Text>
          <Text style={getExtractedStyle15('#aaa', 11, 5)}>{workout.duration} {PROGRESS_TEXT.minutesUnit} · {workout.completedAt ? PROGRESS_TEXT.date(workout.completedAt) : PROGRESS_TEXT.completedUnit}</Text>
        </Card>)}
        {!data.workouts?.length && <Text style={getExtractedStyle16(colors.muted)}>{PROGRESS_TEXT.noWorkouts}</Text>}
      </> : <Text style={getExtractedStyle17('#a4a5a8', 18)}>{error || PROGRESS_TEXT.loginHint}</Text>}
    </View>}
  </ScrollView></Page>
}

function StatsCards({ completed, minutes }: { completed: string; minutes: string }) {
  return <View style={getExtractedStyle18('row', 8)}>
    <View style={getExtractedStyle19(1, '#2a2b30', 12)}><Label>{PROGRESS_TEXT.workouts}</Label><Text style={getExtractedStyle20('#fff', 25, '900')}>{completed}</Text></View>
    <View style={getExtractedStyle21(1, '#2a2b30', 12)}><Label>{PROGRESS_TEXT.minutes}</Label><Text style={getExtractedStyle22('#fff', 25, '900')}>{minutes}</Text></View>
  </View>
}

function WeightChartPlaceholder() {
  return <View style={getExtractedStyle23('#2a2b30', 13, 8, 175)}>
    <Text style={getExtractedStyle24('#fff', 16, '800')}>{PROGRESS_TEXT.weight} · — {PROGRESS_TEXT.kgUnit}</Text>
    <Text style={getExtractedStyle25('#aaa', 10, 4)}>{PROGRESS_GUEST_TEXT.weightHint}</Text>
    <View style={getExtractedStyle26(95, 'row', 'flex-end', 'space-around', 8, 12)}>{GUEST_WEIGHT_CHART.map((barHeight, index) => <View key={`${index}-${barHeight}`} style={getExtractedStyle27(1, barHeight, 2, '#54c9f2')} />)}</View>
  </View>
}

function MeasuredWeightChart({ entries }: { entries: NonNullable<Summary['weightEntries']> }) {
  const visibleEntries = entries.slice(-12)
  const maximumWeight = getMaximumWeight(visibleEntries.map((entry) => entry.weight))
  return <View style={getExtractedStyle28(95, 'row', 'flex-end', 8, 12)}>
    {visibleEntries.map((entry) => <View key={entry.id} style={getExtractedStyle29(1, 'center')}>
      <View style={getExtractedStyle30('80%', getProgressBarHeight(entry.weight, maximumWeight), '#54c9f2', 2)} />
      <Text style={getExtractedStyle31('#aaa', 8, 4)}>{PROGRESS_TEXT.date(entry.recordedAt, true)}</Text>
    </View>)}
  </View>
}
