import { Tabs, router } from 'expo-router'
import { useEffect, useState } from 'react'
import { Pressable } from 'react-native'
import { Lucide } from '@react-native-vector-icons/lucide'
import { BrandLogo, colors, displayFontFamily } from '../../components/ui'
import { HOME_DRAWER_TEXT, PROFILE_TAB_TEXT } from '../../text.constants'
import { useAppDrawer } from '../../components/app-drawer'
import { getAuthenticatedState, setAuthenticatedState, subscribeAuthenticatedState } from '../../lib/auth-state'
import { restoreSession } from '../../lib/api'

export const unstable_settings = { anchor: 'index' }

export default function TabLayout() {
  const { openDrawer } = useAppDrawer()
  const [isAuthenticated, setIsAuthenticated] = useState(getAuthenticatedState() === true)
  useEffect(() => {
    const unsubscribe = subscribeAuthenticatedState(setIsAuthenticated)
    void restoreSession().catch(() => setAuthenticatedState(false))
    return unsubscribe
  }, [])
  return <Tabs screenOptions={{ headerShown: true, headerTitle: () => <BrandLogo color={colors.red} />, headerTitleAlign: 'center', headerStyle: { backgroundColor: '#fff' }, headerShadowVisible: false, headerLeftContainerStyle: { paddingLeft: 8 }, headerRightContainerStyle: { paddingRight: 8 }, headerLeft: () => <Pressable accessibilityRole="button" accessibilityLabel={HOME_DRAWER_TEXT.open} hitSlop={10} onPress={openDrawer} style={{ width: 38, height: 42, justifyContent: 'center' }}><Lucide name="menu" size={21} color={colors.ink} /></Pressable>, headerRight: () => <Pressable accessibilityRole="button" accessibilityLabel={HOME_DRAWER_TEXT.coach} hitSlop={10} onPress={() => router.push('/chat')} style={{ width: 38, height: 42, alignItems: 'center', justifyContent: 'center' }}><Lucide name="zap" size={19} color={colors.red} /></Pressable>, tabBarStyle: { backgroundColor: '#fff', borderTopColor: '#e4e4e8', height: 62, paddingTop: 5, paddingBottom: 4 }, tabBarActiveTintColor: colors.red, tabBarInactiveTintColor: '#999ba0', tabBarLabelStyle: { fontFamily: displayFontFamily, fontSize: 9, fontWeight: '500' }, tabBarIconStyle: { height: 20 }, tabBarItemStyle: { paddingHorizontal: 0 } }}>
    <Tabs.Screen name="profile" options={{ title: isAuthenticated ? PROFILE_TAB_TEXT.authenticated : PROFILE_TAB_TEXT.unauthenticated, tabBarLabel: isAuthenticated ? PROFILE_TAB_TEXT.authenticated : PROFILE_TAB_TEXT.unauthenticated, tabBarIcon: ({ color }) => <Lucide name="user-round" size={18} color={color} /> }} listeners={{ tabPress: (event) => { if (!isAuthenticated) { event.preventDefault(); router.push('/(tabs)/login') } } }} />
    <Tabs.Screen name="training" options={{ title: 'Тренировка', tabBarLabel: 'Тренировка', tabBarIcon: ({ color }) => <Lucide name="dumbbell" size={18} color={color} /> }} />
    <Tabs.Screen name="my-trainings" options={{ title: 'Мои тренировки', tabBarLabel: 'Мои тренировки', tabBarIcon: ({ color }) => <Lucide name="trophy" size={18} color={color} /> }} />
    <Tabs.Screen name="progress" options={{ title: 'Прогресс', tabBarLabel: 'Прогресс', tabBarIcon: ({ color }) => <Lucide name="chart-column-increasing" size={18} color={color} /> }} />
    <Tabs.Screen name="feed" options={{ title: 'Лента', tabBarLabel: 'Лента', tabBarIcon: ({ color }) => <Lucide name="activity" size={18} color={color} /> }} />
    <Tabs.Screen name="index" options={{ href: null, headerShown: false, title: 'Главная' }} />
    <Tabs.Screen name="login" options={{ href: null, title: PROFILE_TAB_TEXT.unauthenticated }} />
    <Tabs.Screen name="level" options={{ href: null }} />
    <Tabs.Screen name="exercises" options={{ href: null }} />
    <Tabs.Screen name="workout" options={{ href: null }} />
    <Tabs.Screen name="create-training" options={{ href: null }} />
    <Tabs.Screen name="premium" options={{ href: null }} />
    <Tabs.Screen name="diagnostics" options={{ href: null, title: 'Журнал ошибок' }} />
  </Tabs>
}
