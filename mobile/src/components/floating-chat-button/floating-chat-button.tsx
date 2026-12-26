import { router, usePathname } from 'expo-router'
import { Image, Pressable, Text, View } from 'react-native'
import { CHAT_SCREEN_TEXT } from '../../text.constants'
import { APP_CONFIG } from '../../constants'
import { floatingChatButtonStyles } from './floating-chat-button.styles'

export function FloatingChatButton() {
  const pathname = usePathname()
  if (pathname === '/chat') return null

  return <View pointerEvents="box-none" style={floatingChatButtonStyles.wrapper}>
    <Pressable accessibilityRole="button" accessibilityLabel={CHAT_SCREEN_TEXT.open} onPress={() => router.push('/chat')} style={floatingChatButtonStyles.button}>
      <View style={floatingChatButtonStyles.imageClip}><Image source={APP_CONFIG.imageAsset} resizeMode="cover" style={floatingChatButtonStyles.image} /></View>
      <View style={floatingChatButtonStyles.badge}>
        <Text style={floatingChatButtonStyles.badgeText}>{CHAT_SCREEN_TEXT.badge}</Text>
      </View>
    </Pressable>
  </View>
}
