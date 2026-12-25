import { router } from 'expo-router'
import { useState } from 'react'
import { Alert, Pressable, ScrollView, Text, View } from 'react-native'
import { Button, HeroBanner, Label, Page, colors } from '../../components/ui'
import { request } from '../../lib/api'
import { GuestAccessOverlay } from '../../components/guest-access'
import { useAuthenticated } from '../../lib/use-authenticated'

const options = [
  { value: 'beginner', title: 'НАЧИНАЮЩИЙ', detail: 'Только начинаю тренироваться', icon: '♧' },
  { value: 'prepared', title: 'ПОДГОТОВЛЕННЫЙ', detail: 'Занимаюсь регулярно', icon: '♨' },
  { value: 'pro', title: 'ПРОФИ', detail: 'Готов к высоким нагрузкам', icon: '♜' },
]

export default function LevelScreen() {
  const [level, setLevel] = useState('prepared')
  const [saving, setSaving] = useState(false)
  const authenticated = useAuthenticated()
  async function save() {
    if (!authenticated) return
    setSaving(true)
    try { await request('/profile/level', { method: 'PATCH', body: JSON.stringify({ level }) }); router.push('/(tabs)/training') }
    catch (error) { Alert.alert('Уровень подготовки', error instanceof Error ? error.message : 'Выбор сохранён только на этом устройстве'); router.push('/(tabs)/training') }
    finally { setSaving(false) }
  }
  return <Page><ScrollView contentContainerStyle={{ paddingBottom: 24 }}><View style={{ paddingHorizontal: 14, paddingTop: 10 }}><Text style={{ color: colors.red, fontSize: 15, fontWeight: '900', marginTop: 12, marginBottom: 8 }}>ВЫБРАТЬ УРОВЕНЬ</Text></View><HeroBanner compact eyebrow="ШАГ 1 ИЗ 2" title="КАКАЯ У ТЕБЯ ПОДГОТОВКА?" /><View style={{ position: 'relative', padding: 14 }}><Text style={{ color: colors.muted, fontSize: 13, lineHeight: 19, marginBottom: 14 }}>Мы подберём интенсивность и сложность упражнений под твой уровень.</Text>{options.map((item, index) => { const selected = item.value === level; return <Pressable key={item.value} onPress={() => setLevel(item.value)} style={{ backgroundColor: selected ? colors.red : '#111113', minHeight: 68, padding: 12, marginBottom: 9, flexDirection: 'row', alignItems: 'center', gap: 12 }}><Text style={{ color: selected ? '#fff' : '#777', fontSize: 10, fontWeight: '900' }}>0{index + 1}</Text><Text style={{ color: '#fff', fontSize: 20 }}>{item.icon}</Text><View style={{ flex: 1 }}><Text style={{ color: '#fff', fontWeight: '900', fontSize: 13 }}>{item.title}</Text><Text style={{ color: '#ddd', fontSize: 11, marginTop: 4 }}>{item.detail}</Text></View><Text style={{ color: '#fff', fontSize: 18 }}>{selected ? '✓' : '◯'}</Text></Pressable> })}<View style={{ backgroundColor: colors.soft, padding: 13, marginVertical: 10 }}><Label>ВЫБРАН УРОВЕНЬ ПОДГОТОВКИ</Label><Text style={{ color: colors.ink, fontWeight: '800' }}>{options.find((item) => item.value === level)?.title}</Text></View><Button title={saving ? 'СОХРАНЯЕМ…' : 'СОХРАНИТЬ И ПРОДОЛЖИТЬ  ›'} disabled={saving} onPress={() => void save()} />{!authenticated && <GuestAccessOverlay onLogin={() => router.push('/(tabs)/login')} />}</View></ScrollView></Page>
}
