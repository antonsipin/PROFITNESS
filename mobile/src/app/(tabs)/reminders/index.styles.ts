import { StyleSheet } from 'react-native'
import { colors } from '../../../constants'

export const reminderStyles = StyleSheet.create({
  scroll: { paddingBottom: 30 },
  content: { paddingHorizontal: 14, paddingTop: 18, gap: 14 },
  title: { color: colors.ink, fontSize: 22, fontWeight: '900', letterSpacing: 0.4 },
  description: { color: colors.muted, fontSize: 12, lineHeight: 18 },
  card: { backgroundColor: '#17181b', borderRadius: 16, padding: 16, gap: 14 },
  heading: { color: colors.red, fontSize: 11, fontWeight: '900', letterSpacing: 1 },
  note: { color: '#aaa', fontSize: 11, lineHeight: 17 },
  timeRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 14 },
  timeValue: { minWidth: 86, color: '#fff', fontSize: 34, fontWeight: '900', textAlign: 'center' },
  timeButton: { width: 42, height: 42, borderRadius: 21, backgroundColor: '#33343a', alignItems: 'center', justifyContent: 'center' },
  timeButtonText: { color: '#fff', fontSize: 23, fontWeight: '700' },
  dayRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 5 },
  dayButton: { flex: 1, minHeight: 38, borderRadius: 9, alignItems: 'center', justifyContent: 'center', backgroundColor: '#33343a' },
  dayButtonActive: { backgroundColor: colors.red },
  dayText: { color: '#aaa', fontSize: 9, fontWeight: '900' },
  dayTextActive: { color: '#fff' },
  primaryButton: { minHeight: 46, borderRadius: 11, paddingHorizontal: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.red },
  secondaryButton: { minHeight: 42, borderRadius: 11, paddingHorizontal: 14, alignItems: 'center', justifyContent: 'center', borderColor: '#55565b', borderWidth: 1 },
  buttonText: { color: '#fff', fontSize: 11, fontWeight: '900' },
  feedback: { color: '#b6fa00', fontSize: 11, lineHeight: 16 },
  error: { color: '#ff777c', fontSize: 11, lineHeight: 16 },
})
