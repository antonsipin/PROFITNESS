import { router, useLocalSearchParams } from 'expo-router'
import { useEffect, useState } from 'react'
import { ScrollView, Text } from 'react-native'
import { Card, Label, Loading, Page, Title, styles } from '../components/ui'
import { isRussianExerciseName, request, type Exercise } from '../lib/api'

export default function ExercisesScreen() {
  const { group = 'Все тело' } = useLocalSearchParams<{ group?: string }>()
  const [items, setItems] = useState<Exercise[]>([])
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  useEffect(() => { let active = true; request<Exercise[]>(`/exercises?muscleGroup=${encodeURIComponent(group)}`).then((data) => { if (active) setItems(data) }).catch((e: unknown) => { if (active) setError(e instanceof Error ? e.message : 'Ошибка загрузки') }).finally(() => { if (active) setLoading(false) }); return () => { active = false } }, [group])
  if (loading) return <Page><Loading message="Подбираем упражнения…" /></Page>
  const russianItems = items.filter((item) => isRussianExerciseName(item.name))
  return <Page><ScrollView contentContainerStyle={{ paddingBottom: 24 }}><Title>{group}</Title><Label>УПРАЖНЕНИЯ</Label>{error ? <Text style={styles.body}>{error}</Text> : russianItems.map((item) => <Card key={item.id} onPress={() => router.push({ pathname: '/workout', params: { id: item.id, name: item.name, duration: String(item.duration), calories: String(item.calories) } })}><Text style={[styles.body, { fontWeight: '800', marginBottom: 6 }]}>{item.name}</Text><Text style={{ color: '#a4a5a8' }}>{item.duration} мин · {item.calories} ккал</Text></Card>)}</ScrollView></Page>
}
