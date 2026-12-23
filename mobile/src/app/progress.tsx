import { useCallback, useState } from 'react'
import { useFocusEffect, router } from 'expo-router'
import { ScrollView, Text } from 'react-native'
import { Button, Card, Label, Loading, Page, Title, styles } from '../components/ui'
import { request } from '../lib/api'

type Summary = { completed: number; totalMinutes: number; currentWeight: number; workouts: { id: string; title: string; duration: number; completedAt: string | null }[] }
export default function ProgressScreen() {
  const [data, setData] = useState<Summary | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  useFocusEffect(useCallback(() => { let active = true; setLoading(true); request<Summary>('/progress').then((value) => { if (active) setData(value) }).catch((e: unknown) => { if (active) setError(e instanceof Error ? e.message : 'Войдите, чтобы видеть прогресс') }).finally(() => { if (active) setLoading(false) }); return () => { active = false } }, []))
  if (loading) return <Page><Loading message="Собираем статистику…" /></Page>
  return <Page><ScrollView contentContainerStyle={{ paddingBottom: 24 }}><Title>Трекер прогресса</Title>{data ? <><Card><Label>ТРЕНИРОВКИ</Label><Text style={{ color: '#f5f5f5', fontSize: 30, fontWeight: '900' }}>{data.completed}</Text></Card><Card><Label>ВРЕМЯ В ЗАЛЕ</Label><Text style={{ color: '#f5f5f5', fontSize: 30, fontWeight: '900' }}>{data.totalMinutes} мин</Text></Card><Card><Label>ТЕКУЩИЙ ВЕС</Label><Text style={{ color: '#f5f5f5', fontSize: 30, fontWeight: '900' }}>{data.currentWeight || '—'} кг</Text></Card>{data.workouts?.map((workout) => <Card key={workout.id}><Text style={styles.body}>{workout.title} · {workout.duration} мин</Text></Card>)}</> : <><Text style={{ color: '#a4a5a8', marginBottom: 18 }}>{error || 'Войдите, чтобы отслеживать прогресс.'}</Text><Button title="ВОЙТИ" onPress={() => router.push('/login')} /></>}</ScrollView></Page>
}
