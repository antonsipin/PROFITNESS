import { displayFontFamily } from '../ui.constants'
import { StyleSheet } from 'react-native'

export const brandLogoStyles = StyleSheet.create({ brandLogo: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 7 }, brandLogoText: { fontFamily: displayFontFamily, fontSize: 15, fontWeight: '900', letterSpacing: 1.3 } })
