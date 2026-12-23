import { Tabs } from 'expo-router'
import { colors } from '../../components/ui'

export default function TabLayout() {
  return <Tabs screenOptions={{ headerShown: false, tabBarStyle: { backgroundColor: '#17181a', borderTopColor: '#303135', height: 64, paddingTop: 7 }, tabBarActiveTintColor: colors.red, tabBarInactiveTintColor: colors.muted, tabBarLabelStyle: { fontSize: 11, fontWeight: '700' } }}>
    <Tabs.Screen name="index" options={{ title: 'Главная', tabBarLabel: 'Главная' }} />
    <Tabs.Screen name="training" options={{ title: 'Тренировки', tabBarLabel: 'Тренировки' }} />
    <Tabs.Screen name="feed" options={{ title: 'Лента', tabBarLabel: 'Лента' }} />
    <Tabs.Screen name="profile" options={{ title: 'Профиль', tabBarLabel: 'Профиль' }} />
  </Tabs>
}
