import { router, useLocalSearchParams } from 'expo-router'
import { useEffect, useState } from 'react'
import { Image, ScrollView, Text, View } from 'react-native'
import { Card, Label, Loading, Page, Title, styles } from '../../components/ui'
import { isRussianExerciseName, request, type Exercise } from '../../lib/api'

export default function ExercisesScreen() {
  const { group = 'Все тело' } = useLocalSearchParams<{ group?: string }>()
  const [items, setItems] = useState<Exercise[]>([])
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  useEffect(() => { let active = true; request<Exercise[]>(`/exercises?muscleGroup=${encodeURIComponent(group)}`).then((data) => { if (active) setItems(data) }).catch((e: unknown) => { if (active) setError(e instanceof Error ? e.message : 'Ошибка загрузки') }).finally(() => { if (active) setLoading(false) }); return () => { active = false } }, [group])
  if (loading) return <Page><Loading message="Подбираем упражнения…" /></Page>
  const russianItems = items.filter((item) => isRussianExerciseName(item.name))
  return <Page><ScrollView contentContainerStyle={{ paddingBottom: 24 }}><View style={{ padding: 14, paddingBottom: 4 }}><Title>{group}</Title><Label>ПОДБОРКА УПРАЖНЕНИЙ</Label></View>{error ? <Text style={styles.body}>{error}</Text> : russianItems.map((item, index) => <Card key={item.id} onPress={() => router.push({ pathname: '/workout', params: { id: item.id, name: item.name, duration: String(item.duration), calories: String(item.calories), animationUrl: item.animationUrl ?? item.image ?? '' } })} ><View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}><View style={{ width: 74, height: 82, backgroundColor: '#777', justifyContent: 'center' }}>{(item.animationUrl || item.image) ? <Image source={{ uri: item.animationUrl || item.image }} style={{ width: 74, height: 82 }} resizeMode="cover" /> : <Text style={{ textAlign: 'center', color: 'white', fontSize: 24 }}>♟</Text>}<Text style={{ position: 'absolute', alignSelf: 'center', color: 'white', fontSize: 20 }}>▶</Text></View><View style={{ flex: 1 }}><Text style={{ color: '#fff', fontSize: 13, fontWeight: '900', lineHeight: 17 }}>{item.name}</Text><Text style={{ color: '#aaa', fontSize: 10, marginTop: 7 }}>◷ {item.duration} мин · {item.calories} ккал</Text></View><Text style={{ color: '#aaa' }}>›</Text></View></Card>)}</ScrollView></Page>
}
