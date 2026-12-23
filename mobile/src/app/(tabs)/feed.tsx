import { useCallback, useState } from 'react'
import { useFocusEffect } from 'expo-router'
import { ScrollView, Text } from 'react-native'
import { Card, Label, Loading, Page, Title, styles } from '../../components/ui'
import { request, type FeedPost } from '../../lib/api'

export default function FeedScreen() {
  const [posts, setPosts] = useState<FeedPost[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  useFocusEffect(useCallback(() => { let active = true; setLoading(true); request<FeedPost[]>(`/feed/posts?guestId=${encodeURIComponent('profitness-mobile')}`).then((data) => { if (active) setPosts(data) }).catch((e: unknown) => { if (active) setError(e instanceof Error ? e.message : 'Ошибка загрузки') }).finally(() => { if (active) setLoading(false) }); return () => { active = false } }, []))
  if (loading) return <Page><Loading message="Загружаем ленту…" /></Page>
  return <Page><ScrollView contentContainerStyle={{ paddingBottom: 24 }}><Title>Сообщество</Title>{error ? <Text style={styles.body}>{error}</Text> : posts.length ? posts.map((post) => <Card key={post.id}><Label>{post.author.fullName}</Label><Text style={styles.body}>{post.content || 'Поделился тренировкой'}</Text><Text style={{ color: '#a4a5a8', marginTop: 10 }}>{Object.values(post.reactionCounts ?? {}).reduce((sum, value) => sum + value, 0)} реакций</Text></Card>) : <Text style={{ color: '#a4a5a8' }}>Публикаций пока нет.</Text>}</ScrollView></Page>
}
