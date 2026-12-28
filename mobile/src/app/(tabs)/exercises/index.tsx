import { Card } from '../../../components/ui/card/card'
import { Loading } from '../../../components/ui/loading/loading'
import { Page } from '../../../components/ui/page/page'
import { Title } from '../../../components/ui/title/title'
import { exercisesStyles, getExtractedStyle0, getExtractedStyle1, getExtractedStyle2, getExtractedStyle3, getExtractedStyle5, getExtractedStyle6, getExtractedStyle7, getExtractedStyle8, getExtractedStyle9 } from './index.styles'
import { router, useLocalSearchParams } from 'expo-router'
import { useEffect, useState } from 'react'
import { Image as NativeImage, Pressable, ScrollView, Text, View } from 'react-native'
import { Image } from 'expo-image'
import { Lucide } from '@react-native-vector-icons/lucide'





import { loadingStyles } from '../../../components/ui/loading/loading.styles'
import { isRussianExerciseName, request, resolveMediaUrl, type Exercise } from '../../../lib/api'
import { EXERCISES_TEXT } from '../../../text.constants'
import { FRONT_ERRORS } from '../../../errors'
import { APP_CONFIG } from '../../../constants'

export default function ExercisesScreen() {
  const { group = EXERCISES_TEXT.defaultGroup } = useLocalSearchParams<{ group?: string }>()
  const [items, setItems] = useState<Exercise[]>([])
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const [loadedGroup, setLoadedGroup] = useState('')
  useEffect(() => {
    let active = true
    request<Exercise[]>(`/exercises?muscleGroup=${encodeURIComponent(group)}`)
      .then((data) => { if (active) { setItems(data); setError(''); setLoadedGroup(group) } })
      .catch((error: unknown) => { if (active) { setError(error instanceof Error ? error.message : FRONT_ERRORS.load); setLoadedGroup(group) } })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [group])
  if (loading || loadedGroup !== group) return <Page><Loading message={EXERCISES_TEXT.loading} /></Page>
  const russianItems = items.filter((item) => isRussianExerciseName(item.name))
  return <Page><ScrollView contentContainerStyle={{ paddingBottom: 24 }}><View style={getExtractedStyle0(14, 4)}><Title>{group}</Title><View style={exercisesStyles.sectionRow}><Pressable accessibilityRole="button" accessibilityLabel={EXERCISES_TEXT.back} onPress={() => router.replace('/(tabs)/training')} style={exercisesStyles.backButton}><Lucide name="arrow-left" size={16} color="#77797d" /><Text style={exercisesStyles.backText}>{EXERCISES_TEXT.back}</Text></Pressable><Text style={exercisesStyles.sectionLabel}>{EXERCISES_TEXT.sectionTitle}</Text></View></View>{error ? <Text style={loadingStyles.body}>{error}</Text> : russianItems.map((item) => <Card key={item.id} onPress={() => router.push({ pathname: '/workout', params: { id: item.id, name: item.name, duration: String(item.duration), calories: String(item.calories), group, animationUrl: item.animationUrl ?? '', imageUrl: item.image ?? '', videoUrl: item.videoUrl ?? '' } })} ><View style={getExtractedStyle1('row', 'center', 10)}><View style={getExtractedStyle2(74, 82, '#777', 'center')}>{(item.animationUrl || item.image) ? <Image source={{ uri: resolveMediaUrl(item.animationUrl || item.image) }} style={getExtractedStyle3(74, 82)} contentFit="cover" autoplay /> : <NativeImage source={APP_CONFIG.imageAsset} style={getExtractedStyle3(74, 82)} resizeMode="cover" /> }<Text style={getExtractedStyle5('absolute', 'center', 'white', 20)}>{EXERCISES_TEXT.play}</Text></View><View style={getExtractedStyle6(1)}><Text style={getExtractedStyle7('#fff', 13, '900', 17)}>{item.name}</Text><Text style={getExtractedStyle8('#aaa', 10, 7)}>{EXERCISES_TEXT.clock} {item.duration} {EXERCISES_TEXT.minutes} · {item.calories} {EXERCISES_TEXT.calories}</Text></View><Text style={getExtractedStyle9('#aaa')}>{EXERCISES_TEXT.next}</Text></View></Card>)}</ScrollView></Page>
}
