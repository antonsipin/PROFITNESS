import { Card } from '../../../components/ui/card/card'
import { Label } from '../../../components/ui/label/label'
import { Loading } from '../../../components/ui/loading/loading'
import { Page } from '../../../components/ui/page/page'
import { Title } from '../../../components/ui/title/title'
import { getExtractedStyle0, getExtractedStyle1, getExtractedStyle2, getExtractedStyle3, getExtractedStyle4, getExtractedStyle5, getExtractedStyle6, getExtractedStyle7, getExtractedStyle8, getExtractedStyle9 } from './index.styles'
import { router, useLocalSearchParams } from 'expo-router'
import { useEffect, useState } from 'react'
import { Image, ScrollView, Text, View } from 'react-native'





import { loadingStyles } from '../../../components/ui/loading/loading.styles'
import { isRussianExerciseName, request, type Exercise } from '../../../lib/api'
import { EXERCISES_TEXT } from '../../../text.constants'
import { FRONT_ERRORS } from '../../../errors'

export default function ExercisesScreen() {
  const { group = EXERCISES_TEXT.defaultGroup } = useLocalSearchParams<{ group?: string }>()
  const [items, setItems] = useState<Exercise[]>([])
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  useEffect(() => { let active = true; request<Exercise[]>(`/exercises?muscleGroup=${encodeURIComponent(group)}`).then((data) => { if (active) setItems(data) }).catch((error: unknown) => { if (active) setError(error instanceof Error ? error.message : FRONT_ERRORS.load) }).finally(() => { if (active) setLoading(false) }); return () => { active = false } }, [group])
  if (loading) return <Page><Loading message={EXERCISES_TEXT.loading} /></Page>
  const russianItems = items.filter((item) => isRussianExerciseName(item.name))
  return <Page><ScrollView contentContainerStyle={{ paddingBottom: 24 }}><View style={getExtractedStyle0(14, 4)}><Title>{group}</Title><Label>{EXERCISES_TEXT.sectionTitle}</Label></View>{error ? <Text style={loadingStyles.body}>{error}</Text> : russianItems.map((item) => <Card key={item.id} onPress={() => router.push({ pathname: '/workout', params: { id: item.id, name: item.name, duration: String(item.duration), calories: String(item.calories), animationUrl: item.animationUrl ?? '', imageUrl: item.image ?? '' } })} ><View style={getExtractedStyle1('row', 'center', 10)}><View style={getExtractedStyle2(74, 82, '#777', 'center')}>{(item.animationUrl || item.image) ? <Image source={{ uri: item.animationUrl || item.image }} style={getExtractedStyle3(74, 82)} resizeMode="cover" /> : <Text style={getExtractedStyle4('center', 'white', 24)}>♟</Text>}<Text style={getExtractedStyle5('absolute', 'center', 'white', 20)}>{EXERCISES_TEXT.play}</Text></View><View style={getExtractedStyle6(1)}><Text style={getExtractedStyle7('#fff', 13, '900', 17)}>{item.name}</Text><Text style={getExtractedStyle8('#aaa', 10, 7)}>{EXERCISES_TEXT.clock} {item.duration} {EXERCISES_TEXT.minutes} · {item.calories} {EXERCISES_TEXT.calories}</Text></View><Text style={getExtractedStyle9('#aaa')}>{EXERCISES_TEXT.next}</Text></View></Card>)}</ScrollView></Page>
}
