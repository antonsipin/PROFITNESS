import { Stack } from 'expo-router'
import { StatusBar } from 'expo-status-bar'
import { colors } from '../components/ui'

export default function RootLayout() {
  return <><StatusBar style="light" /><Stack screenOptions={{ headerStyle: { backgroundColor: colors.bg }, headerTintColor: colors.text, contentStyle: { backgroundColor: colors.bg }, headerShadowVisible: false }}>
    <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
    <Stack.Screen name="login" options={{ title: 'Вход' }} />
    <Stack.Screen name="exercises" options={{ title: 'Упражнения' }} />
    <Stack.Screen name="progress" options={{ title: 'Прогресс' }} />
    <Stack.Screen name="premium" options={{ title: 'PRO FITNESS+' }} />
    <Stack.Screen name="workout" options={{ title: 'Тренировка' }} />
  </Stack></>
}
