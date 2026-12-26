import { colors, UI_TEXT } from '../../../constants'
import { Text, View } from 'react-native'
import { Lucide } from '@react-native-vector-icons/lucide'

import { brandLogoStyles } from './brand-logo.styles'

export function BrandLogo({ color = colors.text }: { color?: string }) {
  return <View accessibilityRole="image" accessibilityLabel={UI_TEXT.brand} style={brandLogoStyles.brandLogo}><Lucide name="dumbbell" size={16} color={color} /><Text style={[brandLogoStyles.brandLogoText, { color }]}>{UI_TEXT.brand}</Text></View>
}
