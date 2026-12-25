import { useLocalSearchParams, router } from 'expo-router'
import { useEffect, useState } from 'react'
import { Alert, Image, ScrollView, Text, View } from 'react-native'
import { Button, Page, colors } from '../../components/ui'
import { request } from '../../lib/api'
import { useAuthenticated } from '../../lib/use-authenticated'
import { GUEST_ACCESS_TEXT } from '../../text.constants'

export default function WorkoutScreen() {
  const { id = '', name = 'Тренировка', duration = '5', animationUrl = '' } = useLocalSearchParams<{ id?: string; name?: string; duration?: string; animationUrl?: string }>()
  const totalSeconds = Math.max(60, Number(duration) * 60)
  const [seconds, setSeconds] = useState(totalSeconds)
  const [running, setRunning] = useState(false)
  const [saving, setSaving] = useState(false)
  const authenticated = useAuthenticated()
  useEffect(() => { if (!running) return; const timer = setInterval(() => setSeconds((value) => Math.max(0, value - 1)), 1000); return () => clearInterval(timer) }, [running])
  const elapsed = `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`
  async function finish() {
    setRunning(false)
    if (!authenticated) {
      Alert.alert('Тренировка завершена', GUEST_ACCESS_TEXT.workoutNotSaved, [
        { text: GUEST_ACCESS_TEXT.action, onPress: () => router.push('/(tabs)/login') },
        { text: 'ЗАКРЫТЬ' },
      ])
      return
    }
    setSaving(true)
    try {
      await request('/trainings/complete', { method: 'POST', body: JSON.stringify({ exerciseId: id, duration: Math.max(1, Math.ceil((totalSeconds - seconds) / 60)), title: name }) })
      Alert.alert('Тренировка завершена', 'Результат сохранён в прогрессе.', [{ text: 'Отлично', onPress: () => router.replace('/(tabs)/training') }])
    } catch (error) {
      Alert.alert('Не удалось сохранить тренировку', error instanceof Error ? error.message : 'Проверьте вход в аккаунт')
    } finally {
      setSaving(false)
    }
  }
  return <Page><ScrollView contentContainerStyle={{ padding: 14, paddingBottom: 28 }}><View style={{ borderRadius: 18, overflow: 'hidden', backgroundColor: '#050505', paddingBottom: 16 }}><View style={{ backgroundColor: colors.soft, paddingVertical: 15 }}><Text style={{ color: colors.red, fontSize: 24, fontWeight: '900', textAlign: 'center' }}>Тренировка</Text><Text style={{ color: colors.ink, fontSize: 14, fontWeight: '800', textAlign: 'center' }}>Выполняй в своём темпе</Text></View>{animationUrl ? <Image source={{ uri: animationUrl }} style={{ height: 260, width: '100%', backgroundColor: '#111' }} resizeMode="contain" /> : <Image source={require('../../../assets/gym-hero.png')} style={{ height: 220, width: '100%' }} resizeMode="cover" />}<Text style={{ color: '#fff', fontSize: 18, fontWeight: '900', textAlign: 'center', padding: 16, textTransform: 'uppercase' }}>{name}</Text><Text style={{ color: '#fff', fontSize: 50, fontWeight: '900', textAlign: 'center', marginTop: 14, marginBottom: 22 }}>{elapsed}</Text><View style={{ paddingHorizontal: 12 }}><Button title={running ? 'ПАУЗА Ⅱ' : seconds < totalSeconds ? 'ПРОДОЛЖИТЬ ▶' : 'НАЧАТЬ ▶'} onPress={() => setRunning((value) => !value)} /><View style={{ height: 10 }} /><Button title={saving ? 'СОХРАНЯЕМ…' : authenticated ? 'ЗАВЕРШИТЬ И СОХРАНИТЬ' : GUEST_ACCESS_TEXT.workoutFinish} secondary disabled={saving} onPress={() => void finish()} /></View><View style={{ backgroundColor: '#303033', borderRadius: 30, margin: 12, padding: 12, flexDirection: 'row', alignItems: 'center', gap: 9 }}><Text style={{ color: '#fff', backgroundColor: colors.red, overflow: 'hidden', padding: 9, borderRadius: 30 }}>AI</Text><View><Text style={{ color: '#fff', fontSize: 12, fontWeight: '900' }}>Совет тренера</Text><Text style={{ color: '#ddd', fontSize: 10 }}>Следи за техникой и дыши спокойно.</Text></View></View></View></ScrollView></Page>
}
