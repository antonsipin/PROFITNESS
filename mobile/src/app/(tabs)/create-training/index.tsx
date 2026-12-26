import { Button } from '../../../components/ui/button/button'
import { Field } from '../../../components/ui/field/field'
import { HeroBanner } from '../../../components/ui/hero-banner/hero-banner'
import { Label } from '../../../components/ui/label/label'
import { Page } from '../../../components/ui/page/page'
import { colors } from '../../../constants'
import { getExtractedStyle0, getExtractedStyle1, getExtractedStyle2, getExtractedStyle3, getExtractedStyle4, getExtractedStyle5, getExtractedStyle6, getExtractedStyle7, getExtractedStyle8, getExtractedStyle9, getExtractedStyle10, getExtractedStyle11, getExtractedStyle12, getExtractedStyle13, getExtractedStyle14, getExtractedStyle15, getExtractedStyle16, getExtractedStyle17, getExtractedStyle18, getExtractedStyle19, getExtractedStyle20, getExtractedStyle21, getExtractedStyle22, getExtractedStyle23, getExtractedStyle24, getExtractedStyle25, getExtractedStyle26, getExtractedStyle27, getExtractedStyle28, getExtractedStyle29, getExtractedStyle30, getExtractedStyle31 } from './index.styles'
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router'
import { useCallback, useState } from 'react'
import { Alert, Image, Pressable, ScrollView, Text, View } from 'react-native'
import { Lucide } from '@react-native-vector-icons/lucide'






import { request, type Exercise } from '../../../lib/api'
import { CREATE_TRAINING_TEXT, GUEST_ACCESS_TEXT, TRAINING_SCREEN_TEXT } from '../../../text.constants'
import { useAuthenticated } from '../../../lib/use-authenticated'

type Plan = { id: string; title: string; content: string }
type BuilderMode = 'base' | 'manual' | 'ai'

export default function CreateTrainingScreen() {
  const authenticated = useAuthenticated()
  const { id } = useLocalSearchParams<{ id?: string }>()
  const [mode, setMode] = useState<BuilderMode | null>(id ? 'manual' : null)
  const [title, setTitle] = useState<string>(CREATE_TRAINING_TEXT.defaultTitle)
  const [content, setContent] = useState('')
  const [group, setGroup] = useState<string>(TRAINING_SCREEN_TEXT.groups[1])
  const [exercises, setExercises] = useState<Exercise[]>([])
  const [selectedIds, setSelectedIds] = useState<string[]>([])
  const [exerciseLoading, setExerciseLoading] = useState(false)
  const [exerciseError, setExerciseError] = useState('')
  const [prompt, setPrompt] = useState('')
  const [aiReady, setAiReady] = useState(false)
  const [busy, setBusy] = useState(false)
  const [loading, setLoading] = useState(Boolean(id))
  const [authRequired, setAuthRequired] = useState(false)

  useFocusEffect(useCallback(() => {
    if (!id || !authenticated) {
      setLoading(false)
      return
    }
    let active = true
    setLoading(true)
    request<Plan[]>('/trainings/custom').then((plans) => {
      const plan = plans.find((item) => item.id === id)
      if (!plan) throw new Error(CREATE_TRAINING_TEXT.loadErrorTitle)
      if (active) {
        setTitle(plan.title)
        setContent(plan.content)
        setMode('manual')
      }
    }).catch((error: unknown) => {
      if (active) Alert.alert(CREATE_TRAINING_TEXT.loadErrorTitle, error instanceof Error ? error.message : CREATE_TRAINING_TEXT.loginError)
    }).finally(() => {
      if (active) setLoading(false)
    })
    return () => { active = false }
  }, [id, authenticated]))

  async function loadExercises(nextGroup: string) {
    setExerciseLoading(true)
    setExerciseError('')
    try {
      setExercises(await request<Exercise[]>(`/exercises?muscleGroup=${encodeURIComponent(nextGroup)}`))
    } catch (error) {
      setExerciseError(error instanceof Error ? error.message : CREATE_TRAINING_TEXT.exercisesError)
    } finally {
      setExerciseLoading(false)
    }
  }

  function chooseMode(nextMode: BuilderMode) {
    setMode(nextMode)
    if (nextMode === 'base') {
      setContent('')
      setSelectedIds([])
      void loadExercises(group)
    } else if (nextMode === 'manual' && !id) {
      setContent(CREATE_TRAINING_TEXT.manualDefault)
    } else if (nextMode === 'ai') {
      setPrompt('')
      setAiReady(false)
      setContent('')
    }
  }

  function addExercise(exercise: Exercise) {
    if (selectedIds.includes(exercise.id)) return
    setSelectedIds((current) => [...current, exercise.id])
    setContent((current) => `${current}${current ? '\n' : ''}${CREATE_TRAINING_TEXT.addedExerciseLine(exercise.name)}`)
  }

  async function generateWithAi() {
    if (!prompt.trim()) {
      Alert.alert(CREATE_TRAINING_TEXT.aiEmptyPromptTitle, CREATE_TRAINING_TEXT.aiEmptyPromptMessage)
      return
    }
    setBusy(true)
    try {
      const response = await request<{ content: string }>('/chat/messages', { method: 'POST', body: JSON.stringify({ content: `${CREATE_TRAINING_TEXT.aiPromptPrefix}${prompt.trim()}` }) })
      setContent(response.content)
      setAiReady(true)
    } catch (error) {
      Alert.alert(CREATE_TRAINING_TEXT.aiError, error instanceof Error ? error.message : CREATE_TRAINING_TEXT.loginError)
    } finally {
      setBusy(false)
    }
  }

  async function save() {
    if (!authenticated) {
      setAuthRequired(true)
      return
    }
    if (!title.trim() || !content.trim()) {
      Alert.alert(CREATE_TRAINING_TEXT.emptyFieldsTitle, CREATE_TRAINING_TEXT.emptyFieldsMessage)
      return
    }
    setBusy(true)
    try {
      await request(id ? `/trainings/custom/${id}` : '/trainings/custom', {
        method: id ? 'PATCH' : 'POST',
        body: JSON.stringify({ title: title.trim(), content: content.trim() }),
      })
      Alert.alert(CREATE_TRAINING_TEXT.savedTitle, id ? CREATE_TRAINING_TEXT.updatedMessage : CREATE_TRAINING_TEXT.savedMessage, [
        { text: CREATE_TRAINING_TEXT.open, onPress: () => router.replace('/(tabs)/my-trainings') },
      ])
    } catch (error) {
      Alert.alert(CREATE_TRAINING_TEXT.saveError, error instanceof Error ? error.message : CREATE_TRAINING_TEXT.loginError)
    } finally {
      setBusy(false)
    }
  }

  const options = [
    { mode: 'base' as const, icon: 'dumbbell' as const, title: CREATE_TRAINING_TEXT.optionBase, detail: CREATE_TRAINING_TEXT.optionBaseDescription },
    { mode: 'manual' as const, icon: 'file-text' as const, title: CREATE_TRAINING_TEXT.optionManual, detail: CREATE_TRAINING_TEXT.optionManualDescription },
    { mode: 'ai' as const, icon: 'sparkles' as const, title: CREATE_TRAINING_TEXT.optionAi, detail: CREATE_TRAINING_TEXT.optionAiDescription },
  ]

  return <Page><ScrollView contentContainerStyle={{ paddingBottom: 24 }}>
    <View style={getExtractedStyle0(14, 10)}>
      <Text style={getExtractedStyle1(colors.red, 15, '900', 12, 8)}>{id ? CREATE_TRAINING_TEXT.editTitle.toUpperCase() : CREATE_TRAINING_TEXT.header}</Text>
    </View>
    <HeroBanner compact eyebrow={CREATE_TRAINING_TEXT.label} title={id ? CREATE_TRAINING_TEXT.editTitle.toUpperCase() : CREATE_TRAINING_TEXT.title.toUpperCase()} />
    <View style={getExtractedStyle2(420, 14, 13, 22, '#111113')}>
      {!mode && options.map((option) => <Pressable key={option.mode} accessibilityRole="button" onPress={() => chooseMode(option.mode)} style={getExtractedStyle3(72, 'row', 'flex-start', 11, 12, 8, 1, '#2b2b2f', 8, '#1b1b1e')}>
        <Lucide name={option.icon} size={17} color={colors.red} style={getExtractedStyle4(1)} />
        <View style={getExtractedStyle5(1)}>
          <Text style={getExtractedStyle6('#fff', 13, '900')}>{option.title}</Text>
          <Text style={getExtractedStyle7('#aaa', 10, 15, 4)}>{option.detail}</Text>
        </View>
      </Pressable>)}

      {mode && !id && <Pressable accessibilityRole="button" onPress={() => setMode(null)} style={getExtractedStyle8('row', 'center', 7, 3, 12)}><Lucide name="arrow-left" size={16} color="#fff" /><Text style={getExtractedStyle9('#fff', 10, '800')}>{CREATE_TRAINING_TEXT.chooseMethod}</Text></Pressable>}

      {mode === 'base' && <View>
        <Text style={getExtractedStyle10('#fff', 15, '900', 10)}>{CREATE_TRAINING_TEXT.optionBase}</Text>
        <Text style={getExtractedStyle11('#aaa', 11, 8)}>{CREATE_TRAINING_TEXT.chooseGroup}</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 7, paddingBottom: 10 }}>
          {TRAINING_SCREEN_TEXT.groups.slice(1).map((item) => <Pressable key={item} accessibilityRole="button" accessibilityState={{ selected: group === item }} onPress={() => { setGroup(item); void loadExercises(item) }} style={getExtractedStyle12(11, 8, 18, group === item ? colors.red : '#303033')}><Text style={getExtractedStyle13('#fff', 10, '800')}>{item}</Text></Pressable>)}
        </ScrollView>
        {selectedIds.length > 0 && <Text style={getExtractedStyle14('#aaa', 11, 8)}>{CREATE_TRAINING_TEXT.selectedCount(selectedIds.length)}</Text>}
        {exerciseLoading ? <Text style={getExtractedStyle15('#aaa', 18)}>{CREATE_TRAINING_TEXT.exercisesLoading}</Text> : exerciseError ? <Text style={getExtractedStyle16('#ff747a', 12)}>{exerciseError}</Text> : exercises.map((exercise) => {
          const selected = selectedIds.includes(exercise.id)
          return <Pressable key={exercise.id} accessibilityRole="button" accessibilityState={{ selected }} onPress={() => addExercise(exercise)} style={getExtractedStyle17(64, 'row', 'center', 10, 8, 7, 7, '#1b1b1e')}>
            {exercise.animationUrl || exercise.image ? <Image source={{ uri: exercise.animationUrl || exercise.image }} style={getExtractedStyle18(48, 48, 5, '#333')} resizeMode="cover" /> : <View style={getExtractedStyle19(48, 48, 'center', 'center', '#303033')}><Lucide name="dumbbell" size={19} color="#aaa" /></View>}
            <View style={getExtractedStyle20(1)}><Text style={getExtractedStyle21('#fff', 12, '800')}>{exercise.name}</Text><Text style={getExtractedStyle22('#999', 10, 3)}>{exercise.muscleGroup}</Text></View>
            <Lucide name={selected ? 'check' : 'plus'} size={18} color={colors.red} />
          </Pressable>
        })}
        {selectedIds.length > 0 && <><Field placeholder={CREATE_TRAINING_TEXT.titlePlaceholder} value={title} onChangeText={setTitle} /><Field placeholder={CREATE_TRAINING_TEXT.contentPlaceholder} value={content} onChangeText={setContent} multiline textAlignVertical="top" style={getExtractedStyle23(120, 12)} /><Button title={busy ? CREATE_TRAINING_TEXT.saving : CREATE_TRAINING_TEXT.save} disabled={busy} onPress={() => void save()} /></>}
      </View>}

      {mode === 'manual' && <View>
        <Text style={getExtractedStyle24('#fff', 15, '900', 12)}>{CREATE_TRAINING_TEXT.optionManual}</Text>
        <Field placeholder={CREATE_TRAINING_TEXT.titlePlaceholder} value={title} onChangeText={setTitle} />
        <Field placeholder={CREATE_TRAINING_TEXT.contentPlaceholder} value={content} onChangeText={setContent} multiline textAlignVertical="top" style={getExtractedStyle25(210, 14)} />
        <Button title={busy || loading ? CREATE_TRAINING_TEXT.saving : id ? CREATE_TRAINING_TEXT.update : CREATE_TRAINING_TEXT.save} disabled={busy || loading} onPress={() => void save()} />
      </View>}

      {mode === 'ai' && <View>
        <Text style={getExtractedStyle26('#fff', 15, '900', 12)}>{CREATE_TRAINING_TEXT.optionAi}</Text>
        {!aiReady ? <>
          <Label>{CREATE_TRAINING_TEXT.aiPromptLabel}</Label>
          <Field placeholder={CREATE_TRAINING_TEXT.aiPromptPlaceholder} value={prompt} onChangeText={setPrompt} multiline textAlignVertical="top" style={getExtractedStyle27(120, 12)} />
          <Button title={busy ? CREATE_TRAINING_TEXT.aiGenerating : CREATE_TRAINING_TEXT.aiGenerate} disabled={busy || !prompt.trim()} onPress={() => void generateWithAi()} />
        </> : <>
          <Text style={getExtractedStyle28('#aaa', 11, 7)}>{CREATE_TRAINING_TEXT.aiResult}</Text>
          <Field placeholder={CREATE_TRAINING_TEXT.titlePlaceholder} value={title} onChangeText={setTitle} />
          <Field value={content} editable={false} multiline textAlignVertical="top" style={getExtractedStyle29(210, 14)} />
          <Button title={busy ? CREATE_TRAINING_TEXT.saving : CREATE_TRAINING_TEXT.save} disabled={busy} onPress={() => void save()} />
        </>}
      </View>}
      {authRequired && <View style={getExtractedStyle30(12)}><Text style={getExtractedStyle31('#ff777c', 12, 8)}>{GUEST_ACCESS_TEXT.createTraining}</Text><Button title={GUEST_ACCESS_TEXT.action} onPress={() => router.push('/(tabs)/login')} /></View>}
    </View>
  </ScrollView></Page>
}
