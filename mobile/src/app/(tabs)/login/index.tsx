import { Button } from '../../../components/ui/button/button'
import { Field } from '../../../components/ui/field/field'
import { Page } from '../../../components/ui/page/page'
import { colors, APP_CONFIG } from '../../../constants'
import { getExtractedStyle0, getExtractedStyle1, getExtractedStyle2, getExtractedStyle3, getExtractedStyle4, getExtractedStyle5, getExtractedStyle6, getExtractedStyle7, getExtractedStyle8, getExtractedStyle9 } from './index.styles'
import { router } from 'expo-router'
import { useState } from 'react'
import { Alert, ImageBackground, KeyboardAvoidingView, Platform, ScrollView, Text, View } from 'react-native'




import { forgotPassword, login, register } from '../../../lib/api'
import { AUTH_TEXT } from '../../../text.constants'
import { isEmailAddress } from '../../../lib/email-validation'
import { FRONT_ERRORS } from '../../../errors'

export default function LoginScreen() {
  const [identifier, setIdentifier] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [mode, setMode] = useState<'login' | 'register'>('login')
  const [fullName, setFullName] = useState('')
  async function submit() {
    if (!isEmailAddress(identifier.trim())) { Alert.alert(AUTH_TEXT.invalidEmailTitle, AUTH_TEXT.invalidEmailMessage); return }
    setBusy(true)
    try {
      if (mode === 'register') await register(fullName.trim(), identifier.trim(), password)
      else await login(identifier.trim(), password)
      router.replace('/(tabs)/profile')
    } catch (error) {
      Alert.alert(mode === 'login' ? AUTH_TEXT.loginErrorTitle : AUTH_TEXT.registerErrorTitle, error instanceof Error ? error.message : FRONT_ERRORS.connection)
    } finally { setBusy(false) }
  }

  async function recover() {
    if (!identifier.includes('@')) { Alert.alert(AUTH_TEXT.recoverTitle, AUTH_TEXT.recoverNeedEmail); return }
    try {
      await forgotPassword(identifier.trim())
      Alert.alert(AUTH_TEXT.recoverSentTitle, AUTH_TEXT.recoverSent)
    } catch (error) {
      Alert.alert(AUTH_TEXT.recoverErrorTitle, error instanceof Error ? error.message : FRONT_ERRORS.recoverTryLater)
    }
  }

  return <Page><ScrollView contentContainerStyle={{ paddingBottom: 20 }}><ImageBackground source={APP_CONFIG.imageAsset} resizeMode="cover" style={getExtractedStyle0(344, 'flex-end', 16)}><View style={getExtractedStyle1('absolute', 0, 0, 0, 0, 'rgba(0,0,0,.18)')} /><Text style={getExtractedStyle2('#fff', 35, 36, '900')}>{AUTH_TEXT.hero}</Text></ImageBackground><KeyboardAvoidingView style={getExtractedStyle3(18)} behavior={Platform.OS === 'ios' ? 'padding' : undefined}><Text style={getExtractedStyle4(colors.red, 20, '900', 7)}>{mode === 'login' ? AUTH_TEXT.signIn : AUTH_TEXT.register}</Text><Text style={getExtractedStyle5(colors.muted, 12, 18)}>{AUTH_TEXT.intro}</Text>{mode === 'register' && <Field placeholder={AUTH_TEXT.fullNamePlaceholder} value={fullName} onChangeText={setFullName} />}<Field placeholder={AUTH_TEXT.emailPlaceholder} keyboardType="email-address" autoCapitalize="none" autoCorrect={false} value={identifier} onChangeText={setIdentifier} /><Field placeholder={AUTH_TEXT.passwordPlaceholder} secureTextEntry value={password} onChangeText={setPassword} /><Button title={busy ? AUTH_TEXT.loading : mode === 'login' ? `${AUTH_TEXT.signIn}  ›` : AUTH_TEXT.createAccount} disabled={busy || !isEmailAddress(identifier.trim()) || !password || (mode === 'register' && !fullName)} onPress={() => void submit()} /><Text onPress={() => setMode(mode === 'login' ? 'register' : 'login')} style={getExtractedStyle6(colors.muted, 12, 'center', 15)}>{mode === 'login' ? AUTH_TEXT.noAccount : AUTH_TEXT.hasAccount}<Text style={getExtractedStyle7(colors.red, '800')}>{mode === 'login' ? AUTH_TEXT.registerAction : AUTH_TEXT.signInAction}</Text></Text>{mode === 'login' && <Text onPress={() => void recover()} style={getExtractedStyle8(colors.muted, 12, 'center', 8)}>{AUTH_TEXT.forgotPassword}<Text style={getExtractedStyle9(colors.red, '800')}>{AUTH_TEXT.recoverAction}</Text></Text>}</KeyboardAvoidingView></ScrollView></Page>
}
