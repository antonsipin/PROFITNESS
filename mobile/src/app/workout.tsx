import { useLocalSearchParams, router } from 'expo-router'
import { useEffect, useState } from 'react'
import { Alert, Text, View } from 'react-native'
import { Button, Label, Page, Title, colors } from '../components/ui'
import { request } from '../lib/api'

export default function WorkoutScreen() {
  const { id = '', name = 'Тренировка', duration = '5', calories = '0' } = useLocalSearchParams<{ id?: string; name?: string; duration?: string; calories?: string }>()
  const [seconds, setSeconds] = useState(0)
  const [running, setRunning] = useState(false)
  const [saving, setSaving] = useState(false)
  useEffect(() => { if (!running) return; const timer = setInterval(() => setSeconds((value) => value + 1), 1000); return () => clearInterval(timer) }, [running])
  const elapsed = `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`
  async function finish() { setSaving(true); try { await request('/trainings/complete', { method: 'POST', body: JSON.stringify({ exerciseId: id, duration: Math.max(1, Math.ceil(seconds / 60)), title: name }) }); setRunning(false); Alert.alert('Тренировка завершена', 'Результат сохранён в прогрессе.', [{ text: 'Отлично', onPress: () => router.replace('/(tabs)/training') }]) } catch (error) { Alert.alert('Не удалось сохранить тренировку', error instanceof Error ? error.message : 'Проверьте вход в аккаунт') } finally { setSaving(false) } }
  return <Page><View style={{ flex: 1, justifyContent: 'center', paddingBottom: 55 }}><Label>ТВОЯ ТРЕНИРОВКА</Label><Title>{name}</Title><Text style={{ color: colors.muted, fontSize: 16 }}>{duration} мин · {calories} ккал</Text><Text style={{ color: colors.text, fontSize: 60, fontWeight: '900', textAlign: 'center', marginVertical: 40 }}>{elapsed}</Text><Button title={running ? 'ПАУЗА' : seconds ? 'ПРОДОЛЖИТЬ' : 'НАЧАТЬ'} secondary onPress={() => setRunning((value) => !value)} /><View style={{ height: 12 }} /><Button title={saving ? 'СОХРАНЯЕМ…' : 'ЗАВЕРШИТЬ И СОХРАНИТЬ'} disabled={saving} onPress={() => void finish()} /></View></Page>
}
