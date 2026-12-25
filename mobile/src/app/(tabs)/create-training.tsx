import { router, useFocusEffect, useLocalSearchParams } from 'expo-router'
import { useCallback, useState } from 'react'
import { Alert, Image, Pressable, ScrollView, Text, View } from 'react-native'
import { Lucide } from '@react-native-vector-icons/lucide'
import { Button, Field, HeroBanner, Label, Page, colors } from '../../components/ui'
import { request, type Exercise } from '../../lib/api'
import { CREATE_TRAINING_TEXT, GUEST_ACCESS_TEXT, TRAINING_SCREEN_TEXT } from '../../text.constants'
import { useAuthenticated } from '../../lib/use-authenticated'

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
    <View style={{ paddingHorizontal: 14, paddingTop: 10 }}>
      <Text style={{ color: colors.red, fontSize: 15, fontWeight: '900', marginTop: 12, marginBottom: 8 }}>{id ? CREATE_TRAINING_TEXT.editTitle.toUpperCase() : CREATE_TRAINING_TEXT.header}</Text>
    </View>
    <HeroBanner compact eyebrow={CREATE_TRAINING_TEXT.label} title={id ? CREATE_TRAINING_TEXT.editTitle.toUpperCase() : CREATE_TRAINING_TEXT.title.toUpperCase()} />
    <View style={{ minHeight: 420, margin: 14, padding: 13, borderRadius: 22, backgroundColor: '#111113' }}>
      {!mode && options.map((option) => <Pressable key={option.mode} accessibilityRole="button" onPress={() => chooseMode(option.mode)} style={{ minHeight: 72, flexDirection: 'row', alignItems: 'flex-start', gap: 11, padding: 12, marginBottom: 8, borderWidth: 1, borderColor: '#2b2b2f', borderRadius: 8, backgroundColor: '#1b1b1e' }}>
        <Lucide name={option.icon} size={17} color={colors.red} style={{ marginTop: 1 }} />
        <View style={{ flex: 1 }}>
          <Text style={{ color: '#fff', fontSize: 13, fontWeight: '900' }}>{option.title}</Text>
          <Text style={{ color: '#aaa', fontSize: 10, lineHeight: 15, marginTop: 4 }}>{option.detail}</Text>
        </View>
      </Pressable>)}

      {mode && !id && <Pressable accessibilityRole="button" onPress={() => setMode(null)} style={{ flexDirection: 'row', alignItems: 'center', gap: 7, paddingVertical: 3, marginBottom: 12 }}><Lucide name="arrow-left" size={16} color="#fff" /><Text style={{ color: '#fff', fontSize: 10, fontWeight: '800' }}>{CREATE_TRAINING_TEXT.chooseMethod}</Text></Pressable>}

      {mode === 'base' && <View>
        <Text style={{ color: '#fff', fontSize: 15, fontWeight: '900', marginBottom: 10 }}>{CREATE_TRAINING_TEXT.optionBase}</Text>
        <Text style={{ color: '#aaa', fontSize: 11, marginBottom: 8 }}>{CREATE_TRAINING_TEXT.chooseGroup}</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 7, paddingBottom: 10 }}>
          {TRAINING_SCREEN_TEXT.groups.slice(1).map((item) => <Pressable key={item} accessibilityRole="button" accessibilityState={{ selected: group === item }} onPress={() => { setGroup(item); void loadExercises(item) }} style={{ paddingHorizontal: 11, paddingVertical: 8, borderRadius: 18, backgroundColor: group === item ? colors.red : '#303033' }}><Text style={{ color: '#fff', fontSize: 10, fontWeight: '800' }}>{item}</Text></Pressable>)}
        </ScrollView>
        {selectedIds.length > 0 && <Text style={{ color: '#aaa', fontSize: 11, marginBottom: 8 }}>{CREATE_TRAINING_TEXT.selectedCount(selectedIds.length)}</Text>}
        {exerciseLoading ? <Text style={{ color: '#aaa', paddingVertical: 18 }}>{CREATE_TRAINING_TEXT.exercisesLoading}</Text> : exerciseError ? <Text style={{ color: '#ff747a', paddingVertical: 12 }}>{exerciseError}</Text> : exercises.map((exercise) => {
          const selected = selectedIds.includes(exercise.id)
          return <Pressable key={exercise.id} accessibilityRole="button" accessibilityState={{ selected }} onPress={() => addExercise(exercise)} style={{ minHeight: 64, flexDirection: 'row', alignItems: 'center', gap: 10, padding: 8, marginBottom: 7, borderRadius: 7, backgroundColor: '#1b1b1e' }}>
            {exercise.animationUrl || exercise.image ? <Image source={{ uri: exercise.animationUrl || exercise.image }} style={{ width: 48, height: 48, borderRadius: 5, backgroundColor: '#333' }} resizeMode="cover" /> : <View style={{ width: 48, height: 48, alignItems: 'center', justifyContent: 'center', backgroundColor: '#303033' }}><Lucide name="dumbbell" size={19} color="#aaa" /></View>}
            <View style={{ flex: 1 }}><Text style={{ color: '#fff', fontSize: 12, fontWeight: '800' }}>{exercise.name}</Text><Text style={{ color: '#999', fontSize: 10, marginTop: 3 }}>{exercise.muscleGroup}</Text></View>
            <Lucide name={selected ? 'check' : 'plus'} size={18} color={colors.red} />
          </Pressable>
        })}
        {selectedIds.length > 0 && <><Field placeholder={CREATE_TRAINING_TEXT.titlePlaceholder} value={title} onChangeText={setTitle} /><Field placeholder={CREATE_TRAINING_TEXT.contentPlaceholder} value={content} onChangeText={setContent} multiline textAlignVertical="top" style={{ minHeight: 120, paddingTop: 12 }} /><Button title={busy ? CREATE_TRAINING_TEXT.saving : CREATE_TRAINING_TEXT.save} disabled={busy} onPress={() => void save()} /></>}
      </View>}

      {mode === 'manual' && <View>
        <Text style={{ color: '#fff', fontSize: 15, fontWeight: '900', marginBottom: 12 }}>{CREATE_TRAINING_TEXT.optionManual}</Text>
        <Field placeholder={CREATE_TRAINING_TEXT.titlePlaceholder} value={title} onChangeText={setTitle} />
        <Field placeholder={CREATE_TRAINING_TEXT.contentPlaceholder} value={content} onChangeText={setContent} multiline textAlignVertical="top" style={{ minHeight: 210, paddingTop: 14 }} />
        <Button title={busy || loading ? CREATE_TRAINING_TEXT.saving : id ? CREATE_TRAINING_TEXT.update : CREATE_TRAINING_TEXT.save} disabled={busy || loading} onPress={() => void save()} />
      </View>}

      {mode === 'ai' && <View>
        <Text style={{ color: '#fff', fontSize: 15, fontWeight: '900', marginBottom: 12 }}>{CREATE_TRAINING_TEXT.optionAi}</Text>
        {!aiReady ? <>
          <Label>{CREATE_TRAINING_TEXT.aiPromptLabel}</Label>
          <Field placeholder={CREATE_TRAINING_TEXT.aiPromptPlaceholder} value={prompt} onChangeText={setPrompt} multiline textAlignVertical="top" style={{ minHeight: 120, paddingTop: 12 }} />
          <Button title={busy ? CREATE_TRAINING_TEXT.aiGenerating : CREATE_TRAINING_TEXT.aiGenerate} disabled={busy || !prompt.trim()} onPress={() => void generateWithAi()} />
        </> : <>
          <Text style={{ color: '#aaa', fontSize: 11, marginBottom: 7 }}>{CREATE_TRAINING_TEXT.aiResult}</Text>
          <Field placeholder={CREATE_TRAINING_TEXT.titlePlaceholder} value={title} onChangeText={setTitle} />
          <Field value={content} editable={false} multiline textAlignVertical="top" style={{ minHeight: 210, paddingTop: 14 }} />
          <Button title={busy ? CREATE_TRAINING_TEXT.saving : CREATE_TRAINING_TEXT.save} disabled={busy} onPress={() => void save()} />
        </>}
      </View>}
      {authRequired && <View style={{ paddingTop: 12 }}><Text style={{ color: '#ff777c', fontSize: 12, marginBottom: 8 }}>{GUEST_ACCESS_TEXT.createTraining}</Text><Button title={GUEST_ACCESS_TEXT.action} onPress={() => router.push('/(tabs)/login')} /></View>}
    </View>
  </ScrollView></Page>
}
