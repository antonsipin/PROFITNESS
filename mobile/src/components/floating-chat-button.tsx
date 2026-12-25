import { router, usePathname } from 'expo-router'
import { Image, Pressable, Text, View } from 'react-native'
import { colors } from './ui'
import { CHAT_SCREEN_TEXT } from '../text.constants'

export function FloatingChatButton() {
  const pathname = usePathname()
  if (pathname === '/chat') return null

  return <View pointerEvents="box-none" style={{ position: 'absolute', left: 0, right: 0, bottom: 82, alignItems: 'flex-end', paddingRight: 14 }}>
    <Pressable accessibilityRole="button" accessibilityLabel={CHAT_SCREEN_TEXT.open} onPress={() => router.push('/chat')} style={{ width: 52, height: 52, alignItems: 'center', justifyContent: 'center', borderRadius: 28, borderWidth: 2, borderColor: '#d2b64c', backgroundColor: '#111113', shadowColor: '#000', shadowOpacity: 0.35, shadowRadius: 8, shadowOffset: { width: 0, height: 3 }, elevation: 8 }}>
      <View style={{ width: 46, height: 46, overflow: 'hidden', borderRadius: 23 }}><Image source={require('../../assets/gym-hero.png')} resizeMode="cover" style={{ position: 'absolute', left: -15, width: 69, height: 46 }} /></View>
      <View style={{ position: 'absolute', right: -2, top: -4, minWidth: 19, height: 15, paddingHorizontal: 3, alignItems: 'center', justifyContent: 'center', borderRadius: 8, backgroundColor: colors.red }}>
        <Text style={{ color: '#fff', fontSize: 8, fontWeight: '900' }}>{CHAT_SCREEN_TEXT.badge}</Text>
      </View>
    </Pressable>
  </View>
}
