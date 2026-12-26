import { Button } from '../../../components/ui/button/button'
import { HeroBanner } from '../../../components/ui/hero-banner/hero-banner'
import { Loading } from '../../../components/ui/loading/loading'
import { Page } from '../../../components/ui/page/page'
import { colors } from '../../../constants'
import { displayFontFamily } from '../../../components/ui/ui.constants'
import { getExtractedStyle0, getExtractedStyle1, getExtractedStyle2, getExtractedStyle3, getExtractedStyle4, getExtractedStyle5, getExtractedStyle6, getExtractedStyle7, getExtractedStyle8, getExtractedStyle9, getExtractedStyle10, getExtractedStyle11, getExtractedStyle12, getExtractedStyle13, getExtractedStyle14, getExtractedStyle15, getExtractedStyle16, getExtractedStyle17, getExtractedStyle18, getExtractedStyle19, getExtractedStyle20, getExtractedStyle21, getExtractedStyle22, getExtractedStyle23, getExtractedStyle24, getExtractedStyle25, getExtractedStyle26, getExtractedStyle27, getExtractedStyle28, getExtractedStyle29, getExtractedStyle30, getExtractedStyle31, getExtractedStyle32, getExtractedStyle33, getExtractedStyle34, getExtractedStyle35, getExtractedStyle36, getExtractedStyle37, getExtractedStyle38 } from './index.styles'
import { router, useFocusEffect } from 'expo-router'
import { useCallback, useState } from 'react'
import { Alert, Image, Pressable, ScrollView, Text, View } from 'react-native'
import { Lucide } from '@react-native-vector-icons/lucide'






import { estimatePlanDuration, formatPlanDate, getPlanContentLines, getPlanExerciseNames } from '../../../lib/training-utils'
import { request, type Exercise } from '../../../lib/api'
import { GuestAccessOverlay } from '../../../components/guest-access/guest-access'
import { MY_TRAININGS_TEXT, TRAINING_SCREEN_TEXT } from '../../../text.constants'
import { useAuthenticated } from '../../../lib/use-authenticated'
import { findExerciseByName } from '../../../lib/workout-utils'

type Plan = { id: string; title: string; content: string; createdAt: string }

export default function MyTrainingsScreen() {
  const authenticated = useAuthenticated()
  const [plans, setPlans] = useState<Plan[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [openedPlan, setOpenedPlan] = useState<Plan | null>(null)
  const [checkedLines, setCheckedLines] = useState<Record<string, boolean>>({})
  const [completingId, setCompletingId] = useState<string | null>(null)
  const [exerciseCatalog, setExerciseCatalog] = useState<Exercise[]>([])
  const [catalogLoading, setCatalogLoading] = useState(false)

  useFocusEffect(useCallback(() => {
    let active = true
    if (!authenticated) {
      setPlans([])
      setOpenedPlan(null)
      setLoading(false)
      setError('')
      return () => { active = false }
    }
    setLoading(true)
    setError('')
    request<Plan[]>('/trainings/custom').then((value) => {
      if (active) setPlans(value)
    }).catch((e: unknown) => {
      if (active) setError(e instanceof Error ? e.message : MY_TRAININGS_TEXT.loginError)
    }).finally(() => {
      if (active) setLoading(false)
    })
    return () => { active = false }
  }, [authenticated]))

  async function complete(plan: Plan) {
    setCompletingId(plan.id)
    try {
      await request(`/trainings/custom/${plan.id}/complete`, { method: 'POST', body: JSON.stringify({ duration: estimatePlanDuration(plan.content) }) })
      Alert.alert(MY_TRAININGS_TEXT.completedTitle, MY_TRAININGS_TEXT.completedMessage)
    } catch (e) {
      Alert.alert(MY_TRAININGS_TEXT.completeErrorTitle, e instanceof Error ? e.message : MY_TRAININGS_TEXT.authError)
    } finally {
      setCompletingId(null)
    }
  }

  function openPlan(plan: Plan) {
    setOpenedPlan(plan)
    setCheckedLines({})
    setCatalogLoading(true)
    request<Exercise[]>('/exercises').then(setExerciseCatalog).catch(() => setExerciseCatalog([])).finally(() => setCatalogLoading(false))
  }

  function startExercise(name: string, index: number) {
    const exercise = findExerciseByName(exerciseCatalog, name)
    router.push({ pathname: '/(tabs)/workout', params: {
      id: exercise?.id ?? `custom-${openedPlan?.id}-${index}`,
      name,
      duration: String(exercise?.duration ?? 5),
      calories: String(exercise?.calories ?? 35),
      animationUrl: exercise?.animationUrl ?? '',
      imageUrl: exercise?.image ?? '',
    } })
  }

  if (loading) return <Page><Loading message={MY_TRAININGS_TEXT.loading} /></Page>

  if (!authenticated) return <Page><ScrollView contentContainerStyle={{ paddingBottom: 28 }}>
    <View style={getExtractedStyle0(14, 10)}><Text style={getExtractedStyle1(colors.red, displayFontFamily, 15, '900', 12, 8)}>{TRAINING_SCREEN_TEXT.sectionTitle}</Text></View>
    <HeroBanner compact eyebrow={TRAINING_SCREEN_TEXT.heroEyebrow} title={TRAINING_SCREEN_TEXT.heroTitle} />
    <View style={getExtractedStyle2('relative', 240, 14, 12, 22, '#111113', 'hidden')}>
      <View pointerEvents="none" style={getExtractedStyle3(1, 214, 12, 1, '#28282b', 11, 0.38)}>
        <View style={getExtractedStyle4('row', 'center', 6, 14, 1, '#252528')}><Lucide name="arrow-left" size={14} color="#aaa" /><Text style={getExtractedStyle5('#aaa', 10, '800')}>{MY_TRAININGS_TEXT.backToGroups}</Text></View>
        <View style={getExtractedStyle6(1, 'center', 'center', 8, 15)}><Lucide name="dumbbell" size={27} color="#777" /><Text style={getExtractedStyle7('#aaa', 11, 'center')}>{MY_TRAININGS_TEXT.restrictedHint}</Text></View>
        <Button title={`${MY_TRAININGS_TEXT.create}  +`} disabled onPress={() => undefined} />
      </View>
      <GuestAccessOverlay variant="restricted-panel" onLogin={() => router.push('/(tabs)/login')} />
    </View>
  </ScrollView></Page>

  return <Page><ScrollView contentContainerStyle={{ paddingBottom: 28 }}>
    <View style={getExtractedStyle8(14, 13, 22, '#111113')}>
      {openedPlan ? <>
        <Pressable accessibilityRole="button" onPress={() => setOpenedPlan(null)} style={getExtractedStyle9(46, 'row', 'center', 'center', 9, 13, 16, 6, '#242529')}>
          <Lucide name="arrow-left" size={19} color="#fff" />
          <Text style={getExtractedStyle10('#fff', 14, '900')}>{MY_TRAININGS_TEXT.back}</Text>
        </Pressable>
        <Text style={getExtractedStyle11('#fff', displayFontFamily, 22, '900', 12)}>{openedPlan.title}</Text>
        <Text style={getExtractedStyle12('#aaa', 10, '800', 1, 10)}>{MY_TRAININGS_TEXT.planExercises}</Text>
        <View style={getExtractedStyle13(8)}>
          {getPlanContentLines(openedPlan.content || MY_TRAININGS_TEXT.missingContent).map((line, index) => {
            const lineKey = `${openedPlan.id}:${index}`
            const isChecked = Boolean(checkedLines[lineKey])
            return <Pressable key={lineKey} accessibilityRole={line.isExercise ? 'checkbox' : undefined} accessibilityState={line.isExercise ? { checked: isChecked } : undefined} disabled={!line.isExercise} onPress={() => setCheckedLines((current) => ({ ...current, [lineKey]: !current[lineKey] }))} style={getExtractedStyle14('row', 'flex-start', 9, line.isExercise ? 10 : 3, 8, line.isExercise ? '#222329' : 'transparent')}>
              {line.isExercise && <View style={getExtractedStyle15(19, 19, 2, 'center', 'center', 4, 1, isChecked ? colors.red : '#777', isChecked ? colors.red : 'transparent')}>{isChecked && <Lucide name="check" size={13} color="#fff" />}</View>}
              <Text style={getExtractedStyle16(1, isChecked ? '#aaa' : '#fff', line.isHeading ? 15 : 13, line.isHeading || line.isExercise ? '800' : '500', 20, isChecked ? 'line-through' : 'none')}>{line.text}</Text>
            </Pressable>
          })}
        </View>
        <Text style={getExtractedStyle17('#aaa', 10, '800', 1, 16, 9)}>{MY_TRAININGS_TEXT.exerciseAnimation}</Text>
        {catalogLoading && <Text style={getExtractedStyle18('#aaa', 11, 8)}>{MY_TRAININGS_TEXT.animationLoading}</Text>}
        {getPlanExerciseNames(openedPlan.content).map((name, index) => {
          const exercise = findExerciseByName(exerciseCatalog, name)
          const image = exercise?.animationUrl || exercise?.image
          return <Pressable key={`${openedPlan.id}:animation:${index}`} accessibilityRole="button" onPress={() => startExercise(name, index)} style={getExtractedStyle19(66, 'row', 'center', 9, 9, 7, 7, '#242529')}>
            <Text style={getExtractedStyle20('#888', 9, '800')}>{String(index + 1).padStart(2, '0')}</Text>
            {image ? <Image source={{ uri: image }} style={getExtractedStyle21(45, 48, 4, '#333')} resizeMode="cover" /> : <View style={getExtractedStyle22(45, 48, 'center', 'center', 4, '#303136')}><Lucide name="dumbbell" size={18} color={colors.red} /></View>}
            <Text numberOfLines={3} style={getExtractedStyle23(1, '#fff', 12, '800', 16)}>{name}</Text>
            <View style={getExtractedStyle24('row', 'center', 4)}><Text style={getExtractedStyle25(colors.red, 9, '900')}>{MY_TRAININGS_TEXT.start}</Text><Lucide name="play" size={13} color={colors.red} /></View>
          </Pressable>
        })}
        <View style={getExtractedStyle26(12)}><Button title={completingId === openedPlan.id ? MY_TRAININGS_TEXT.saving : MY_TRAININGS_TEXT.finishWorkout} disabled={completingId !== null} onPress={() => void complete(openedPlan)} /></View>
      </> : <>
        <Text style={getExtractedStyle27('#fff', displayFontFamily, 19, '900', 12)}>{MY_TRAININGS_TEXT.title}</Text>
        {error ? <><Text style={getExtractedStyle28('#ddd', 13, 19, 12)}>{error}</Text><Button title={MY_TRAININGS_TEXT.login} onPress={() => router.push('/(tabs)/login')} /></> : plans.length ? plans.map((plan) => <View key={plan.id} style={getExtractedStyle29(11, 9, 1, '#d7d7da', 4, colors.red, 8, '#eeeeef')}>
          <View style={getExtractedStyle30('row', 'center', 8)}>
            <View style={getExtractedStyle31(38, 38, 'center', 'center', '#111113')}><Lucide name="dumbbell" size={18} color="#fff" /></View>
            <Text numberOfLines={2} style={getExtractedStyle32(1, '#111113', displayFontFamily, 17, '900')}>{plan.title}</Text>
            <Text style={getExtractedStyle33(colors.red, 10, '800')}>{formatPlanDate(plan.createdAt)}</Text>
          </View>
          <Text numberOfLines={5} style={getExtractedStyle34('#454549', 13, '600', 19, 8)}>{plan.content || MY_TRAININGS_TEXT.missingContent}</Text>
          <View style={getExtractedStyle35('row', 'wrap', 7, 11, 46)}>
            <ActionButton label={MY_TRAININGS_TEXT.open} icon="play" primary onPress={() => openPlan(plan)} />
            <ActionButton label={MY_TRAININGS_TEXT.edit} icon="square-pen" onPress={() => router.push({ pathname: '/(tabs)/create-training', params: { id: plan.id } })} />
            <ActionButton label={completingId === plan.id ? MY_TRAININGS_TEXT.saving : MY_TRAININGS_TEXT.complete} icon="check" disabled={completingId !== null} onPress={() => void complete(plan)} />
          </View>
        </View>) : <Text style={getExtractedStyle36('#ddd', 13, 19, 14)}>{MY_TRAININGS_TEXT.empty}</Text>}
        <Button title={`${MY_TRAININGS_TEXT.create}  +`} onPress={() => router.push('/(tabs)/create-training')} />
      </>}
    </View>
  </ScrollView></Page>
}

function ActionButton({ label, icon, onPress, primary = false, disabled = false }: { label: string; icon: 'play' | 'square-pen' | 'check'; onPress: () => void; primary?: boolean; disabled?: boolean }) {
  return <Pressable accessibilityRole="button" disabled={disabled} onPress={onPress} style={getExtractedStyle37(36, 'row', 'center', 'center', 5, 10, 1, primary ? colors.red : '#d0d0d4', 5, primary ? colors.red : '#fff', disabled && !primary ? 0.5 : 1)}>
    <Lucide name={icon} size={14} color={primary ? '#fff' : colors.red} />
    <Text style={getExtractedStyle38(primary ? '#fff' : '#111113', 10, '900')}>{label}</Text>
  </Pressable>
}
