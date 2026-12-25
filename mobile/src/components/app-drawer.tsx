import { createContext, useContext, useState, type PropsWithChildren } from 'react'
import { Modal, Pressable, ScrollView, Text, View } from 'react-native'
import { router } from 'expo-router'
import { Lucide } from '@react-native-vector-icons/lucide'
import { BrandLogo, colors, displayFontFamily } from './ui'
import { HOME_DRAWER_TEXT } from '../text.constants'

type DrawerContextValue = { openDrawer: () => void; closeDrawer: () => void }
const DrawerContext = createContext<DrawerContextValue | null>(null)

const drawerItems = [
  { title: HOME_DRAWER_TEXT.level, route: '/level' as const, icon: 'trophy' as const },
  { title: HOME_DRAWER_TEXT.training, route: '/training' as const, icon: 'dumbbell' as const },
  { title: HOME_DRAWER_TEXT.myTrainings, route: '/my-trainings' as const, icon: 'trophy' as const },
  { title: HOME_DRAWER_TEXT.createTraining, route: '/create-training' as const, icon: 'square-pen' as const },
  { title: HOME_DRAWER_TEXT.premium, route: '/premium' as const, icon: 'star' as const },
  { title: HOME_DRAWER_TEXT.coach, route: '/chat' as const, icon: 'message-circle' as const },
]

export function AppDrawerProvider({ children }: PropsWithChildren) {
  const [isOpen, setIsOpen] = useState(false)
  const closeDrawer = () => setIsOpen(false)
  return <DrawerContext.Provider value={{ openDrawer: () => setIsOpen(true), closeDrawer }}>
    {children}
    <Modal visible={isOpen} transparent animationType="fade" onRequestClose={closeDrawer}>
      <View style={{ flex: 1, flexDirection: 'row', backgroundColor: 'rgba(0,0,0,.62)' }}>
        <View style={{ width: '86%', maxWidth: 410, height: '100%', paddingTop: 24, paddingHorizontal: 18, paddingBottom: 18, backgroundColor: 'rgba(232,232,234,.98)' }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingBottom: 16 }}>
            <BrandLogo color="#171719" />
            <Pressable accessibilityRole="button" accessibilityLabel={HOME_DRAWER_TEXT.close} onPress={closeDrawer} hitSlop={10} style={{ width: 40, height: 40, alignItems: 'center', justifyContent: 'center' }}><Lucide name="x" size={22} color={colors.red} /></Pressable>
          </View>
          <Pressable accessibilityRole="button" accessibilityLabel={HOME_DRAWER_TEXT.login} onPress={() => { closeDrawer(); router.push('/(tabs)/login') }} style={{ minHeight: 74, flexDirection: 'row', alignItems: 'center', gap: 12, borderBottomWidth: 1, borderBottomColor: 'rgba(23,23,25,.18)' }}>
            <View style={{ width: 42, height: 42, borderRadius: 24, backgroundColor: colors.red, alignItems: 'center', justifyContent: 'center' }}><Lucide name="user-round" size={21} color="#fff" /></View>
            <Text style={{ flex: 1, fontFamily: displayFontFamily, color: '#171719', fontSize: 17, fontWeight: '900', textTransform: 'uppercase' }}>{HOME_DRAWER_TEXT.login}</Text>
            <Lucide name="chevron-right" size={16} color="#171719" />
          </Pressable>
          <ScrollView contentContainerStyle={{ paddingTop: 12 }}>
            {drawerItems.map((item) => <Pressable key={item.title} accessibilityRole="button" onPress={() => { closeDrawer(); router.push(item.route) }} style={{ minHeight: 56, flexDirection: 'row', alignItems: 'center', gap: 12, borderBottomWidth: 1, borderBottomColor: 'rgba(23,23,25,.14)' }}><Lucide name={item.icon} size={19} color={colors.red} /><Text style={{ flex: 1, color: '#171719', fontSize: 14, fontWeight: '700' }}>{item.title}</Text><Lucide name="chevron-right" size={14} color="#171719" /></Pressable>)}
          </ScrollView>
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel={HOME_DRAWER_TEXT.close} onPress={closeDrawer} style={{ flex: 1 }} />
      </View>
    </Modal>
  </DrawerContext.Provider>
}

export function useAppDrawer() {
  const context = useContext(DrawerContext)
  if (!context) throw new Error('useAppDrawer must be used inside AppDrawerProvider')
  return context
}
