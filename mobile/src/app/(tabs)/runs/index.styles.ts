import { StyleSheet } from 'react-native'
import { colors } from '../../../constants'

export const runStyles = StyleSheet.create({
  scroll: { paddingBottom: 30 },
  content: { paddingHorizontal: 14, paddingTop: 18, gap: 14 },
  intro: { gap: 7 },
  title: { color: colors.ink, fontSize: 22, fontWeight: '900', letterSpacing: 0.4 },
  description: { color: colors.muted, fontSize: 12, lineHeight: 18 },
  card: { backgroundColor: '#17181b', borderRadius: 16, padding: 16, gap: 14 },
  heading: { color: colors.red, fontSize: 11, fontWeight: '900', letterSpacing: 1 },
  metrics: { flexDirection: 'row', gap: 9 },
  metric: { flex: 1, backgroundColor: '#25262b', borderRadius: 12, padding: 12, gap: 7 },
  metricLabel: { color: '#aaa', fontSize: 9, fontWeight: '800' },
  metricValue: { color: '#fff', fontSize: 23, fontWeight: '900' },
  note: { color: '#aaa', fontSize: 11, lineHeight: 17 },
  button: { minHeight: 46, borderRadius: 11, paddingHorizontal: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.red },
  buttonDisabled: { opacity: 0.55 },
  buttonText: { color: '#fff', fontSize: 11, fontWeight: '900' },
  error: { color: '#ff777c', fontSize: 11, lineHeight: 16 },
  routeCard: { backgroundColor: '#f0f0f2', borderRadius: 12, padding: 13, gap: 8, borderLeftWidth: 3, borderLeftColor: colors.red },
  routeDate: { color: colors.ink, fontSize: 12, fontWeight: '900' },
  routeDetails: { color: '#55565b', fontSize: 11 },
  routePreview: { height: 76, width: 140, overflow: 'hidden', borderRadius: 8, backgroundColor: '#e0e0e3' },
  routeLine: { position: 'absolute', height: 3, borderRadius: 2, backgroundColor: colors.red },
  empty: { color: '#888', fontSize: 12, textAlign: 'center', paddingVertical: 20 },
})

export function routeSegmentStyle(segment: { x: number; y: number; length: number; angle: number }) {
  return { left: segment.x - segment.length / 2, top: segment.y, width: segment.length, transform: [{ rotate: `${segment.angle}rad` }] } as const
}
