import { colors } from '../../constants'
import { displayFontFamily } from '../ui/ui.constants'
import { getExtractedStyle0, getExtractedStyle1, getExtractedStyle2, getExtractedStyle3, getExtractedStyle4 } from './guest-access.styles'
import { Pressable, Text, View, useWindowDimensions } from 'react-native'
import { Lucide } from '@react-native-vector-icons/lucide'


import { GUEST_ACCESS_TEXT } from '../../text.constants'

export function GuestAccessOverlay({ onLogin, variant = 'default' }: { onLogin: () => void; variant?: 'default' | 'training' | 'restricted-panel' }) {
  const { height: windowHeight } = useWindowDimensions()
  const training = variant === 'training'
  const restrictedPanel = variant === 'restricted-panel'
  const trainingTop = Math.max(250, windowHeight - 360)
  return <View style={getExtractedStyle0('absolute', 5, training ? 2 : restrictedPanel ? 1 : 0, training ? 2 : restrictedPanel ? 1 : 0, training ? trainingTop : restrictedPanel ? 1 : 0, training ? undefined : restrictedPanel ? 1 : 0, training ? 126 : undefined, 'center', 'center', training ? 8 : restrictedPanel ? 14 : 14, training ? 'transparent' : restrictedPanel ? 'rgba(15,15,17,.45)' : 'rgba(12,12,14,.76)')}>
    <View style={getExtractedStyle1('100%', 340, 'center', training || restrictedPanel ? 0 : 20, training || restrictedPanel ? 0 : 1, '#343438', training || restrictedPanel ? 0 : 10, training || restrictedPanel ? 'transparent' : '#111113')}>
      <Lucide name="lock-keyhole" size={training ? 21 : 25} color={colors.red} />
      <Text style={getExtractedStyle2('#fff', displayFontFamily, training ? 15 : 17, '900', 'center', training ? 7 : 10)}>{GUEST_ACCESS_TEXT.required}</Text>
      <Pressable accessibilityRole="button" onPress={onLogin} style={getExtractedStyle3(training ? 42 : 44, 'row', 'center', 'center', 7, 'stretch', colors.red)}>
        <Text style={getExtractedStyle4('#fff', displayFontFamily, 14, '900')}>{GUEST_ACCESS_TEXT.action}</Text>
        <Lucide name="chevron-right" size={17} color="#fff" />
      </Pressable>
    </View>
  </View>
}
