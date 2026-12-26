import { BrandLogo } from '../ui/brand-logo/brand-logo'
import { colors, DRAWER_ITEMS, UI_TEXT } from '../../constants'
import { displayFontFamily } from '../ui/ui.constants'
import { getExtractedStyle0, getExtractedStyle1, getExtractedStyle2, getExtractedStyle3, getExtractedStyle4, getExtractedStyle5, getExtractedStyle6, getExtractedStyle7, getExtractedStyle8, getExtractedStyle9 } from './app-drawer.styles'
import { createContext, useContext, useState, type PropsWithChildren } from 'react'
import { Modal, Pressable, ScrollView, Text, View } from 'react-native'
import { router } from 'expo-router'
import { Lucide } from '@react-native-vector-icons/lucide'



import { HOME_DRAWER_TEXT } from '../../text.constants'

type DrawerContextValue = { openDrawer: () => void; closeDrawer: () => void }
const DrawerContext = createContext<DrawerContextValue | null>(null)

export function AppDrawerProvider({ children }: PropsWithChildren) {
  const [isOpen, setIsOpen] = useState(false)
  const closeDrawer = () => setIsOpen(false)
  return <DrawerContext.Provider value={{ openDrawer: () => setIsOpen(true), closeDrawer }}>
    {children}
    <Modal visible={isOpen} transparent animationType="fade" onRequestClose={closeDrawer}>
      <View style={getExtractedStyle0(1, 'row', 'rgba(0,0,0,.62)')}>
        <View style={getExtractedStyle1('86%', 410, '100%', 24, 18, 18, 'rgba(232,232,234,.98)')}>
          <View style={getExtractedStyle2('row', 'center', 'space-between', 16)}>
            <BrandLogo color="#171719" />
            <Pressable accessibilityRole="button" accessibilityLabel={HOME_DRAWER_TEXT.close} onPress={closeDrawer} hitSlop={10} style={getExtractedStyle3(40, 40, 'center', 'center')}><Lucide name="x" size={22} color={colors.red} /></Pressable>
          </View>
          <Pressable accessibilityRole="button" accessibilityLabel={HOME_DRAWER_TEXT.login} onPress={() => { closeDrawer(); router.push('/(tabs)/login') }} style={getExtractedStyle4(74, 'row', 'center', 12, 1, 'rgba(23,23,25,.18)')}>
            <View style={getExtractedStyle5(42, 42, 24, colors.red, 'center', 'center')}><Lucide name="user-round" size={21} color="#fff" /></View>
            <Text style={getExtractedStyle6(1, displayFontFamily, '#171719', 17, '900', 'uppercase')}>{HOME_DRAWER_TEXT.login}</Text>
            <Lucide name="chevron-right" size={16} color="#171719" />
          </Pressable>
          <ScrollView contentContainerStyle={{ paddingTop: 12 }}>
            {DRAWER_ITEMS.map((item) => <Pressable key={item.title} accessibilityRole="button" onPress={() => { closeDrawer(); router.push(item.route) }} style={getExtractedStyle7(56, 'row', 'center', 12, 1, 'rgba(23,23,25,.14)')}><Lucide name={item.icon} size={19} color={colors.red} /><Text style={getExtractedStyle8(1, '#171719', 14, '700')}>{item.title}</Text><Lucide name="chevron-right" size={14} color="#171719" /></Pressable>)}
          </ScrollView>
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel={HOME_DRAWER_TEXT.close} onPress={closeDrawer} style={getExtractedStyle9(1)} />
      </View>
    </Modal>
  </DrawerContext.Provider>
}

export function useAppDrawer() {
  const context = useContext(DrawerContext)
  if (!context) throw new Error(UI_TEXT.appDrawerContextError)
  return context
}
