// Extracted React Native styles for exercises.tsx.
import { StyleSheet } from 'react-native'
import { colors } from '../../../constants'
import { displayFontFamily } from '../../../components/ui/ui.constants'

export const exercisesStyles = StyleSheet.create({
  sectionRow: { minHeight: 38, justifyContent: 'center' },
  backButton: { position: 'absolute', left: 0, zIndex: 1, minHeight: 38, flexDirection: 'row', alignItems: 'center', gap: 4 },
  backText: { color: '#77797d', fontSize: 12, fontWeight: '800' },
  sectionLabel: { color: colors.muted, fontFamily: displayFontFamily, fontSize: 11, fontWeight: '800', letterSpacing: 1, textAlign: 'center', textTransform: 'uppercase' },
})

export function getExtractedStyle0(...values: unknown[]): never { return { padding: values[0], paddingBottom: values[1] } as never }
export function getExtractedStyle1(...values: unknown[]): never { return { flexDirection: values[0], alignItems: values[1], gap: values[2] } as never }
export function getExtractedStyle2(...values: unknown[]): never { return { width: values[0], height: values[1], backgroundColor: values[2], justifyContent: values[3] } as never }
export function getExtractedStyle3(...values: unknown[]): never { return { width: values[0], height: values[1] } as never }
export function getExtractedStyle4(...values: unknown[]): never { return { textAlign: values[0], color: values[1], fontSize: values[2] } as never }
export function getExtractedStyle5(...values: unknown[]): never { return { position: values[0], alignSelf: values[1], color: values[2], fontSize: values[3] } as never }
export function getExtractedStyle6(...values: unknown[]): never { return { flex: values[0] } as never }
export function getExtractedStyle7(...values: unknown[]): never { return { color: values[0], fontSize: values[1], fontWeight: values[2], lineHeight: values[3] } as never }
export function getExtractedStyle8(...values: unknown[]): never { return { color: values[0], fontSize: values[1], marginTop: values[2] } as never }
export function getExtractedStyle9(...values: unknown[]): never { return { color: values[0] } as never }
