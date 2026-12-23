import { router } from 'expo-router'
import { useState } from 'react'
import { Alert, KeyboardAvoidingView, Platform, Text } from 'react-native'
import { Button, Field, Page, Title, colors } from '../components/ui'
import { login } from '../lib/api'

export default function LoginScreen() {
  const [identifier, setIdentifier] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  async function submit() { setBusy(true); try { await login(identifier.trim(), password); router.replace('/(tabs)/profile') } catch (error) { Alert.alert('Не удалось войти', error instanceof Error ? error.message : 'Проверьте подключение') } finally { setBusy(false) } }
  return <Page><KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined}><Title>Войти в аккаунт</Title><Text style={{ color: colors.muted, marginBottom: 22 }}>Авторизуйтесь, чтобы сохранять тренировки и отслеживать прогресс.</Text><Field placeholder="Email, телефон или имя пользователя" autoCapitalize="none" value={identifier} onChangeText={setIdentifier} /><Field placeholder="Пароль" secureTextEntry value={password} onChangeText={setPassword} /><Button title={busy ? 'ВХОД…' : 'ВОЙТИ'} disabled={busy || !identifier || !password} onPress={() => void submit()} /></KeyboardAvoidingView></Page>
}
