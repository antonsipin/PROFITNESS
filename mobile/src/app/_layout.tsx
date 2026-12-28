import { BrandLogo } from '../components/ui/brand-logo/brand-logo'
import { colors } from '../constants'
import { getExtractedStyle0, getExtractedStyle1, getExtractedStyle2, getExtractedStyle3, getExtractedStyle4 } from './_layout.styles'
import { Stack, router } from 'expo-router'
import { StatusBar } from 'expo-status-bar'
import { Component, useEffect, type ErrorInfo, type PropsWithChildren } from 'react'
import { Pressable, Text, View } from 'react-native'
import { Lucide } from '@react-native-vector-icons/lucide'
import * as Notifications from 'expo-notifications'


import { AppDrawerProvider, useAppDrawer } from '../components/app-drawer/app-drawer'
import { FloatingChatButton } from '../components/floating-chat-button/floating-chat-button'
import { installGlobalErrorLogging, logError } from '../lib/error-logger'
import { ERROR_LOG_TEXT, HOME_DRAWER_TEXT, LAYOUT_TEXT } from '../text.constants'
import '../lib/run-location-task'
import '../lib/health-background'
import '../lib/notification-setup'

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
      return <View style={getExtractedStyle0(1, 'center', 24, colors.bg)}><Text style={getExtractedStyle1(colors.red, 20, '900')}>{ERROR_LOG_TEXT.globalError}</Text><Text style={getExtractedStyle2(colors.muted, 8)}>{LAYOUT_TEXT.restartHint}</Text></View>
    }
    return this.props.children
  }
}

export default function RootLayout() {
  useEffect(() => {
    const subscription = Notifications.addNotificationResponseReceivedListener((response) => {
      if (response.notification.request.content.data?.route === '/training') router.push('/training')
    })
    return () => subscription.remove()
  }, [])
  return <AppErrorBoundary><AppDrawerProvider><RootNavigator /></AppDrawerProvider></AppErrorBoundary>
}

function RootNavigator() {
  const { openDrawer } = useAppDrawer()
  const menuButton = () => <Pressable accessibilityRole="button" accessibilityLabel={HOME_DRAWER_TEXT.open} hitSlop={10} onPress={openDrawer} style={getExtractedStyle3(42, 42, 'center', 10)}><Lucide name="menu" size={21} color={colors.ink} /></Pressable>
  const chatButton = () => <Pressable accessibilityRole="button" accessibilityLabel={LAYOUT_TEXT.chat} hitSlop={10} onPress={() => router.push('/chat')} style={getExtractedStyle4(42, 42, 'center', 'center')}><Lucide name="zap" size={19} color={colors.red} /></Pressable>
  return <><StatusBar style="light" /><Stack screenOptions={{ headerStyle: { backgroundColor: colors.bg }, headerTintColor: colors.text, headerTitle: () => <BrandLogo color={colors.red} />, headerTitleAlign: 'center', headerLeft: menuButton, headerRight: chatButton, contentStyle: { backgroundColor: colors.bg }, headerShadowVisible: false }}>
    <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
    <Stack.Screen name="chat" options={{ title: LAYOUT_TEXT.chatRouteTitle, headerRight: () => null }} />
  </Stack><FloatingChatButton /></>
}
