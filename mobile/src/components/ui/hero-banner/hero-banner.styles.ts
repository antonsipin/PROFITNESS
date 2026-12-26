import { displayFontFamily } from '../ui.constants'
import { colors } from '../../../constants'
import { StyleSheet } from 'react-native'


export const heroBannerStyles = StyleSheet.create({ image: { opacity: 0.72 }, hero: { minHeight: 286, justifyContent: 'flex-end', padding: 16, overflow: 'hidden', backgroundColor: '#111' }, heroCompact: { minHeight: 132, padding: 16 }, heroShade: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(0,0,0,.34)' }, heroEyebrow: { fontFamily: displayFontFamily, color: colors.red, fontSize: 10, fontWeight: '900', letterSpacing: 1.5, marginBottom: 8 }, heroTitle: { fontFamily: displayFontFamily, color: '#fff', fontSize: 36, lineHeight: 37, fontWeight: '900', textTransform: 'uppercase', maxWidth: 320 }, heroTitleCompact: { fontSize: 24, lineHeight: 25 } })
