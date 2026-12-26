import { colors } from '../../../constants'
import { displayFontFamily } from '../ui.constants'
import { StyleSheet } from 'react-native'


export const labelStyles = StyleSheet.create({ label: { fontFamily: displayFontFamily, color: colors.muted, fontSize: 11, fontWeight: '800', marginBottom: 8, textTransform: 'uppercase', letterSpacing: 1 } })
