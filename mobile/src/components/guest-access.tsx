import { Pressable, Text, View, useWindowDimensions } from 'react-native'
import { Lucide } from '@react-native-vector-icons/lucide'
import { colors, displayFontFamily } from './ui'
import { GUEST_ACCESS_TEXT } from '../text.constants'

export function GuestAccessOverlay({ onLogin, variant = 'default' }: { onLogin: () => void; variant?: 'default' | 'training' | 'restricted-panel' }) {
  const { height: windowHeight } = useWindowDimensions()
  const training = variant === 'training'
  const restrictedPanel = variant === 'restricted-panel'
  const trainingTop = Math.max(250, windowHeight - 360)
  return <View style={{ position: 'absolute', zIndex: 5, left: training ? 2 : restrictedPanel ? 1 : 0, right: training ? 2 : restrictedPanel ? 1 : 0, top: training ? trainingTop : restrictedPanel ? 1 : 0, bottom: training ? undefined : restrictedPanel ? 1 : 0, height: training ? 126 : undefined, alignItems: 'center', justifyContent: 'center', padding: training ? 8 : restrictedPanel ? 14 : 14, backgroundColor: training ? 'transparent' : restrictedPanel ? 'rgba(15,15,17,.45)' : 'rgba(12,12,14,.76)' }}>
    <View style={{ width: '100%', maxWidth: 340, alignItems: 'center', padding: training || restrictedPanel ? 0 : 20, borderWidth: training || restrictedPanel ? 0 : 1, borderColor: '#343438', borderRadius: training || restrictedPanel ? 0 : 10, backgroundColor: training || restrictedPanel ? 'transparent' : '#111113' }}>
      <Lucide name="lock-keyhole" size={training ? 21 : 25} color={colors.red} />
      <Text style={{ color: '#fff', fontFamily: displayFontFamily, fontSize: training ? 15 : 17, fontWeight: '900', textAlign: 'center', marginVertical: training ? 7 : 10 }}>{GUEST_ACCESS_TEXT.required}</Text>
      <Pressable accessibilityRole="button" onPress={onLogin} style={{ minHeight: training ? 42 : 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7, alignSelf: 'stretch', backgroundColor: colors.red }}>
        <Text style={{ color: '#fff', fontFamily: displayFontFamily, fontSize: 14, fontWeight: '900' }}>{GUEST_ACCESS_TEXT.action}</Text>
        <Lucide name="chevron-right" size={17} color="#fff" />
      </Pressable>
    </View>
  </View>
}
