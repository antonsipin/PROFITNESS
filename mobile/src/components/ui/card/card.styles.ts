import { colors } from '../../../constants'
import { StyleSheet, type ViewStyle } from 'react-native'

export const cardStyles = StyleSheet.create({ card: { backgroundColor: colors.panel, borderWidth: 1, borderColor: colors.line, padding: 16, borderRadius: 0, marginBottom: 10 } })
export function getHighlightedCardStyle(color: string): ViewStyle { return { backgroundColor: color, borderColor: color } }
