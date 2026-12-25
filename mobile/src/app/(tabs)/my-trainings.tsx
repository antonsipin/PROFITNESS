import { router, useFocusEffect } from 'expo-router'
import { useCallback, useState } from 'react'
import { Alert, Image, Pressable, ScrollView, Text, View } from 'react-native'
import { Lucide } from '@react-native-vector-icons/lucide'
import { Button, HeroBanner, Loading, Page, colors, displayFontFamily } from '../../components/ui'
import { estimatePlanDuration, formatPlanDate, getPlanContentLines, getPlanExerciseNames } from '../../lib/training-utils'
import { request, type Exercise } from '../../lib/api'
import { GuestAccessOverlay } from '../../components/guest-access'
import { MY_TRAININGS_TEXT, TRAINING_SCREEN_TEXT } from '../../text.constants'
import { useAuthenticated } from '../../lib/use-authenticated'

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
    const exercise = exerciseCatalog.find((item) => item.name.trim().toLocaleLowerCase() === name.trim().toLocaleLowerCase())
    router.push({ pathname: '/(tabs)/workout', params: {
      id: exercise?.id ?? `custom-${openedPlan?.id}-${index}`,
      name,
      duration: String(exercise?.duration ?? 5),
      calories: String(exercise?.calories ?? 35),
      animationUrl: exercise?.animationUrl ?? exercise?.image ?? '',
    } })
  }

  if (loading) return <Page><Loading message={MY_TRAININGS_TEXT.loading} /></Page>

  if (!authenticated) return <Page><ScrollView contentContainerStyle={{ paddingBottom: 28 }}>
    <View style={{ paddingHorizontal: 14, paddingTop: 10 }}><Text style={{ color: colors.red, fontFamily: displayFontFamily, fontSize: 15, fontWeight: '900', marginTop: 12, marginBottom: 8 }}>{TRAINING_SCREEN_TEXT.sectionTitle}</Text></View>
    <HeroBanner compact eyebrow={TRAINING_SCREEN_TEXT.heroEyebrow} title={TRAINING_SCREEN_TEXT.heroTitle} />
    <View style={{ position: 'relative', minHeight: 240, margin: 14, padding: 12, borderRadius: 22, backgroundColor: '#111113', overflow: 'hidden' }}>
      <View pointerEvents="none" style={{ flex: 1, minHeight: 214, padding: 12, borderWidth: 1, borderColor: '#28282b', borderRadius: 11, opacity: 0.38 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingBottom: 14, borderBottomWidth: 1, borderBottomColor: '#252528' }}><Lucide name="arrow-left" size={14} color="#aaa" /><Text style={{ color: '#aaa', fontSize: 10, fontWeight: '800' }}>{MY_TRAININGS_TEXT.backToGroups}</Text></View>
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 8, paddingVertical: 15 }}><Lucide name="dumbbell" size={27} color="#777" /><Text style={{ color: '#aaa', fontSize: 11, textAlign: 'center' }}>{MY_TRAININGS_TEXT.restrictedHint}</Text></View>
        <Button title={`${MY_TRAININGS_TEXT.create}  +`} disabled onPress={() => undefined} />
      </View>
      <GuestAccessOverlay variant="restricted-panel" onLogin={() => router.push('/(tabs)/login')} />
    </View>
  </ScrollView></Page>

  return <Page><ScrollView contentContainerStyle={{ paddingBottom: 28 }}>
    <View style={{ margin: 14, padding: 13, borderRadius: 22, backgroundColor: '#111113' }}>
      {openedPlan ? <>
        <Pressable accessibilityRole="button" onPress={() => setOpenedPlan(null)} style={{ minHeight: 46, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 9, paddingHorizontal: 13, marginBottom: 16, borderRadius: 6, backgroundColor: '#242529' }}>
          <Lucide name="arrow-left" size={19} color="#fff" />
          <Text style={{ color: '#fff', fontSize: 14, fontWeight: '900' }}>{MY_TRAININGS_TEXT.back}</Text>
        </Pressable>
        <Text style={{ color: '#fff', fontFamily: displayFontFamily, fontSize: 22, fontWeight: '900', marginBottom: 12 }}>{openedPlan.title}</Text>
        <Text style={{ color: '#aaa', fontSize: 10, fontWeight: '800', letterSpacing: 1, marginBottom: 10 }}>{MY_TRAININGS_TEXT.planExercises}</Text>
        <View style={{ gap: 8 }}>
          {getPlanContentLines(openedPlan.content || MY_TRAININGS_TEXT.missingContent).map((line, index) => {
            const lineKey = `${openedPlan.id}:${index}`
            const isChecked = Boolean(checkedLines[lineKey])
            return <Pressable key={lineKey} accessibilityRole={line.isExercise ? 'checkbox' : undefined} accessibilityState={line.isExercise ? { checked: isChecked } : undefined} disabled={!line.isExercise} onPress={() => setCheckedLines((current) => ({ ...current, [lineKey]: !current[lineKey] }))} style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 9, padding: line.isExercise ? 10 : 3, borderRadius: 8, backgroundColor: line.isExercise ? '#222329' : 'transparent' }}>
              {line.isExercise && <View style={{ width: 19, height: 19, marginTop: 2, alignItems: 'center', justifyContent: 'center', borderRadius: 4, borderWidth: 1, borderColor: isChecked ? colors.red : '#777', backgroundColor: isChecked ? colors.red : 'transparent' }}>{isChecked && <Lucide name="check" size={13} color="#fff" />}</View>}
              <Text style={{ flex: 1, color: isChecked ? '#aaa' : '#fff', fontSize: line.isHeading ? 15 : 13, fontWeight: line.isHeading || line.isExercise ? '800' : '500', lineHeight: 20, textDecorationLine: isChecked ? 'line-through' : 'none' }}>{line.text}</Text>
            </Pressable>
          })}
        </View>
        <Text style={{ color: '#aaa', fontSize: 10, fontWeight: '800', letterSpacing: 1, marginTop: 16, marginBottom: 9 }}>{MY_TRAININGS_TEXT.exerciseAnimation}</Text>
        {catalogLoading && <Text style={{ color: '#aaa', fontSize: 11, marginBottom: 8 }}>{MY_TRAININGS_TEXT.animationLoading}</Text>}
        {getPlanExerciseNames(openedPlan.content).map((name, index) => {
          const exercise = exerciseCatalog.find((item) => item.name.trim().toLocaleLowerCase() === name.trim().toLocaleLowerCase())
          const image = exercise?.animationUrl || exercise?.image
          return <Pressable key={`${openedPlan.id}:animation:${index}`} accessibilityRole="button" onPress={() => startExercise(name, index)} style={{ minHeight: 66, flexDirection: 'row', alignItems: 'center', gap: 9, padding: 9, marginBottom: 7, borderRadius: 7, backgroundColor: '#242529' }}>
            <Text style={{ color: '#888', fontSize: 9, fontWeight: '800' }}>{String(index + 1).padStart(2, '0')}</Text>
            {image ? <Image source={{ uri: image }} style={{ width: 45, height: 48, borderRadius: 4, backgroundColor: '#333' }} resizeMode="cover" /> : <View style={{ width: 45, height: 48, alignItems: 'center', justifyContent: 'center', borderRadius: 4, backgroundColor: '#303136' }}><Lucide name="dumbbell" size={18} color={colors.red} /></View>}
            <Text numberOfLines={3} style={{ flex: 1, color: '#fff', fontSize: 12, fontWeight: '800', lineHeight: 16 }}>{name}</Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}><Text style={{ color: colors.red, fontSize: 9, fontWeight: '900' }}>{MY_TRAININGS_TEXT.start}</Text><Lucide name="play" size={13} color={colors.red} /></View>
          </Pressable>
        })}
        <View style={{ marginTop: 12 }}><Button title={completingId === openedPlan.id ? MY_TRAININGS_TEXT.saving : MY_TRAININGS_TEXT.finishWorkout} disabled={completingId !== null} onPress={() => void complete(openedPlan)} /></View>
      </> : <>
        <Text style={{ color: '#fff', fontFamily: displayFontFamily, fontSize: 19, fontWeight: '900', marginBottom: 12 }}>{MY_TRAININGS_TEXT.title}</Text>
        {error ? <><Text style={{ color: '#ddd', fontSize: 13, lineHeight: 19, marginBottom: 12 }}>{error}</Text><Button title={MY_TRAININGS_TEXT.login} onPress={() => router.push('/(tabs)/login')} /></> : plans.length ? plans.map((plan) => <View key={plan.id} style={{ padding: 11, marginBottom: 9, borderWidth: 1, borderColor: '#d7d7da', borderLeftWidth: 4, borderLeftColor: colors.red, borderRadius: 8, backgroundColor: '#eeeeef' }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <View style={{ width: 38, height: 38, alignItems: 'center', justifyContent: 'center', backgroundColor: '#111113' }}><Lucide name="dumbbell" size={18} color="#fff" /></View>
            <Text numberOfLines={2} style={{ flex: 1, color: '#111113', fontFamily: displayFontFamily, fontSize: 17, fontWeight: '900' }}>{plan.title}</Text>
            <Text style={{ color: colors.red, fontSize: 10, fontWeight: '800' }}>{formatPlanDate(plan.createdAt)}</Text>
          </View>
          <Text numberOfLines={5} style={{ color: '#454549', fontSize: 13, fontWeight: '600', lineHeight: 19, marginTop: 8 }}>{plan.content || MY_TRAININGS_TEXT.missingContent}</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 7, marginTop: 11, marginLeft: 46 }}>
            <ActionButton label={MY_TRAININGS_TEXT.open} icon="play" primary onPress={() => openPlan(plan)} />
            <ActionButton label={MY_TRAININGS_TEXT.edit} icon="square-pen" onPress={() => router.push({ pathname: '/(tabs)/create-training', params: { id: plan.id } })} />
            <ActionButton label={completingId === plan.id ? MY_TRAININGS_TEXT.saving : MY_TRAININGS_TEXT.complete} icon="check" disabled={completingId !== null} onPress={() => void complete(plan)} />
          </View>
        </View>) : <Text style={{ color: '#ddd', fontSize: 13, lineHeight: 19, marginBottom: 14 }}>{MY_TRAININGS_TEXT.empty}</Text>}
        <Button title={`${MY_TRAININGS_TEXT.create}  +`} onPress={() => router.push('/(tabs)/create-training')} />
      </>}
    </View>
  </ScrollView></Page>
}

function ActionButton({ label, icon, onPress, primary = false, disabled = false }: { label: string; icon: 'play' | 'square-pen' | 'check'; onPress: () => void; primary?: boolean; disabled?: boolean }) {
  return <Pressable accessibilityRole="button" disabled={disabled} onPress={onPress} style={{ minHeight: 36, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5, paddingHorizontal: 10, borderWidth: 1, borderColor: primary ? colors.red : '#d0d0d4', borderRadius: 5, backgroundColor: primary ? colors.red : '#fff', opacity: disabled && !primary ? 0.5 : 1 }}>
    <Lucide name={icon} size={14} color={primary ? '#fff' : colors.red} />
    <Text style={{ color: primary ? '#fff' : '#111113', fontSize: 10, fontWeight: '900' }}>{label}</Text>
  </Pressable>
}
