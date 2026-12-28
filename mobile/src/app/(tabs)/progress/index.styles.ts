import { StyleSheet } from 'react-native'
import { colors } from '../../../constants'

export const progressStyles = StyleSheet.create({
  scrollContent: { paddingBottom: 28 },
  titleWrap: { paddingHorizontal: 14, paddingTop: 10 },
  content: { paddingHorizontal: 14, gap: 12, paddingTop: 14 },
  card: { backgroundColor: '#17181b', borderRadius: 16, padding: 14, gap: 12 },
  sectionHeading: { color: colors.red, fontSize: 11, fontWeight: '900', letterSpacing: 1 },
  statsRow: { flexDirection: 'row', gap: 8 },
  statCard: { flex: 1, backgroundColor: '#25262b', borderRadius: 12, padding: 12, gap: 7 },
  statLabel: { color: '#aaa', fontSize: 10, fontWeight: '800' },
  statValue: { color: '#fff', fontSize: 25, fontWeight: '900' },
  statUnit: { color: '#aaa', fontSize: 10, marginTop: 2 },
  subCard: { backgroundColor: '#25262b', borderRadius: 13, padding: 13, gap: 10 },
  cardHeading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  cardTitle: { color: '#fff', fontSize: 14, fontWeight: '900', flexShrink: 1 },
  value: { color: '#fff', fontSize: 28, fontWeight: '900' },
  unit: { color: '#aaa', fontSize: 12, fontWeight: '600' },
  muted: { color: '#aaa', fontSize: 11, lineHeight: 16 },
  periodRow: { flexDirection: 'row', gap: 4, backgroundColor: '#202126', borderRadius: 9, padding: 3 },
  periodButton: { flex: 1, minHeight: 30, paddingHorizontal: 6, alignItems: 'center', justifyContent: 'center', borderRadius: 7 },
  periodButtonActive: { backgroundColor: colors.red },
  periodText: { color: '#aaa', fontSize: 9, fontWeight: '800' },
  periodTextActive: { color: '#fff' },
  chart: { height: 112, flexDirection: 'row', alignItems: 'flex-end', gap: 5, paddingTop: 4, paddingHorizontal: 2 },
  chartColumn: { width: 28, alignItems: 'center', justifyContent: 'flex-end', gap: 6, height: '100%' },
  chartTrack: { height: 88, width: '100%', justifyContent: 'flex-end', alignItems: 'center' },
  chartBar: { width: '70%', minWidth: 4, borderRadius: 4, backgroundColor: '#54c9f2' },
  workoutBar: { backgroundColor: '#b6fa00' },
  calorieBar: { backgroundColor: '#ff5b13' },
  chartLabel: { color: '#aaa', fontSize: 8, textAlign: 'center' },
  chartLegend: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  legendDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: '#54c9f2' },
  legendText: { color: '#aaa', fontSize: 9 },
  stepRing: { width: 136, height: 136, borderRadius: 68, borderWidth: 10, borderColor: '#42434a', alignItems: 'center', justifyContent: 'center', alignSelf: 'center', gap: 3 },
  stepValue: { color: '#fff', fontSize: 23, fontWeight: '900' },
  stepCaption: { color: '#aaa', fontSize: 10 },
  stepGoalRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  goalActions: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  goalButton: { width: 30, height: 30, borderRadius: 15, backgroundColor: '#3a3b40', alignItems: 'center', justifyContent: 'center' },
  goalButtonText: { color: '#fff', fontSize: 18, fontWeight: '700' },
  goalValue: { minWidth: 62, textAlign: 'center', color: '#fff', fontSize: 13, fontWeight: '800' },
  actionButton: { minHeight: 40, borderRadius: 10, paddingHorizontal: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.red },
  actionButtonText: { color: '#fff', fontSize: 11, fontWeight: '900' },
  workoutItem: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: '#414248', paddingTop: 9, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  workoutInfo: { flex: 1, gap: 3 },
  workoutName: { color: '#fff', fontSize: 12, fontWeight: '800' },
  workoutMeta: { color: '#aaa', fontSize: 10 },
  workoutMetric: { color: '#fff', fontSize: 11, fontWeight: '800' },
  empty: { color: '#888', fontSize: 11, textAlign: 'center', paddingVertical: 12 },
  placeholder: { position: 'relative', minHeight: 520, margin: 14, padding: 14, borderRadius: 18, backgroundColor: '#17181b', overflow: 'hidden' },
  placeholderContent: { opacity: 0.38, gap: 14 },
})

export function chartBarStyle(height: number, color: string) {
  return { height, backgroundColor: color } as const
}

export function stepRingStyle(progress: number) {
  const progressAngle = Math.min(100, Math.max(0, progress))
  return { borderTopColor: progressAngle > 12 ? '#b6fa00' : '#42434a', borderRightColor: progressAngle > 37 ? '#b6fa00' : '#42434a', borderBottomColor: progressAngle > 62 ? '#b6fa00' : '#42434a', borderLeftColor: progressAngle > 87 ? '#b6fa00' : '#42434a' } as const
}
