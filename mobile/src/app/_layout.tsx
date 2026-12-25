import { Stack, router } from 'expo-router'
import { StatusBar } from 'expo-status-bar'
import { Component, type ErrorInfo, type PropsWithChildren } from 'react'
import { Pressable, Text, View } from 'react-native'
import { Lucide } from '@react-native-vector-icons/lucide'
import { BrandLogo, colors } from '../components/ui'
import { AppDrawerProvider, useAppDrawer } from '../components/app-drawer'
import { FloatingChatButton } from '../components/floating-chat-button'
import { installGlobalErrorLogging, logError } from '../lib/error-logger'
import { ERROR_LOG_TEXT } from '../text.constants'

installGlobalErrorLogging()

class AppErrorBoundary extends Component<PropsWithChildren, { hasError: boolean }> {
  state = { hasError: false }

  static getDerivedStateFromError() {
    return { hasError: true }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    void logError('react-boundary', error, { componentStack: info.componentStack?.slice(0, 4_000) })
  }

  render() {
    if (this.state.hasError) {
      return <View style={{ flex: 1, justifyContent: 'center', padding: 24, backgroundColor: colors.bg }}><Text style={{ color: colors.red, fontSize: 20, fontWeight: '900' }}>{ERROR_LOG_TEXT.globalError}</Text><Text style={{ color: colors.muted, marginTop: 8 }}>Перезапустите приложение. Подробности доступны в профиле → журнал ошибок.</Text></View>
    }
    return this.props.children
  }
}

export default function RootLayout() {
  return <AppErrorBoundary><AppDrawerProvider><RootNavigator /></AppDrawerProvider></AppErrorBoundary>
}

function RootNavigator() {
  const { openDrawer } = useAppDrawer()
  const menuButton = () => <Pressable accessibilityRole="button" accessibilityLabel="Открыть меню" hitSlop={10} onPress={openDrawer} style={{ width: 42, height: 42, justifyContent: 'center', paddingLeft: 10 }}><Lucide name="menu" size={21} color={colors.ink} /></Pressable>
  const chatButton = () => <Pressable accessibilityRole="button" accessibilityLabel="Написать тренеру" hitSlop={10} onPress={() => router.push('/chat')} style={{ width: 42, height: 42, alignItems: 'center', justifyContent: 'center' }}><Lucide name="zap" size={19} color={colors.red} /></Pressable>
  return <><StatusBar style="light" /><Stack screenOptions={{ headerStyle: { backgroundColor: colors.bg }, headerTintColor: colors.text, headerTitle: () => <BrandLogo color={colors.red} />, headerTitleAlign: 'center', headerLeft: menuButton, headerRight: chatButton, contentStyle: { backgroundColor: colors.bg }, headerShadowVisible: false }}>
    <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
    <Stack.Screen name="chat" options={{ title: 'PRO FITNESS AI', headerRight: () => null }} />
  </Stack><FloatingChatButton /></>
}
