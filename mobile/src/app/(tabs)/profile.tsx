import { router, useFocusEffect } from 'expo-router'
import { useCallback, useState } from 'react'
import { Alert, ScrollView, Text } from 'react-native'
import { Button, Card, Label, Loading, Page, Title, styles } from '../../components/ui'
import { clearSession, logout, request, restoreSession, type UserProfile } from '../../lib/api'

export default function ProfileScreen() {
  const [user, setUser] = useState<UserProfile | null>(null)
  const [checking, setChecking] = useState(true)
  const [signedIn, setSignedIn] = useState(false)
  useFocusEffect(useCallback(() => { let active = true; setChecking(true); restoreSession().then(async (ok) => { if (!active) return; setSignedIn(ok); if (ok) { try { setUser(await request<UserProfile>('/profile')) } catch { await clearSession(); setSignedIn(false) } } }).catch(() => setSignedIn(false)).finally(() => { if (active) setChecking(false) }); return () => { active = false } }, []))
  async function signOut() { try { await logout() } catch { await clearSession() } setSignedIn(false); setUser(null); Alert.alert('Вы вышли из аккаунта') }
  if (checking) return <Page><Loading /></Page>
  return <Page><ScrollView contentContainerStyle={{ paddingBottom: 24 }}><Title>Профиль</Title>{signedIn && user ? <><Card><Label>АККАУНТ</Label><Text style={[styles.body, { fontSize: 21, fontWeight: '800' }]}>{user.fullName}</Text><Text style={{ color: '#a4a5a8', marginTop: 4 }}>{user.email}</Text></Card><Card><Label>МОИ ДАННЫЕ</Label><Text style={styles.body}>Уровень: {user.level}</Text><Text style={[styles.body, { marginTop: 6 }]}>Рост: {user.height || '—'} см · Вес: {user.weight || '—'} кг · Возраст: {user.age || '—'}</Text></Card><Button title="ВЫЙТИ ИЗ АККАУНТА" secondary onPress={() => void signOut()} /></> : <><Text style={[styles.body, { color: '#a4a5a8', marginBottom: 20 }]}>Войдите, чтобы сохранять тренировки и прогресс.</Text><Button title="ВОЙТИ В АККАУНТ" onPress={() => router.push('/login')} /></>}</ScrollView></Page>
}
