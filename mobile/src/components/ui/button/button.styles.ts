import { colors } from '../../../constants'
import { displayFontFamily } from '../ui.constants'
import { StyleSheet, type ViewStyle } from 'react-native'


export const buttonStyles = StyleSheet.create({ button: { minHeight: 52, borderRadius: 0, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 18, backgroundColor: colors.red, elevation: 6 }, secondary: { backgroundColor: colors.panel, borderWidth: 1, borderColor: colors.line }, buttonText: { fontFamily: displayFontFamily, color: colors.text, fontWeight: '800', fontSize: 15 } })
export function getDisabledButtonStyle(): ViewStyle { return { opacity: 0.55 } }
