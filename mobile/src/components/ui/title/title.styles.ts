import { colors } from '../../../constants'
import { displayFontFamily } from '../ui.constants'
import { StyleSheet } from 'react-native'


export const titleStyles = StyleSheet.create({ title: { fontFamily: displayFontFamily, fontSize: 24, lineHeight: 29, fontWeight: '900', color: colors.red, marginBottom: 12, textTransform: 'uppercase' } })
