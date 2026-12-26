import { colors } from '../../../constants'
import { StyleSheet } from 'react-native'
export const workoutStyles = StyleSheet.create({
  screen: {
    flex: 1,
    paddingHorizontal: 12,
    paddingTop: 10,
    paddingBottom: 8,
  },
  panel: {
    flex: 1,
    minHeight: 0,
    borderRadius: 18,
    overflow: 'hidden',
    backgroundColor: '#050505',
    paddingBottom: 10,
  },
  header: {
    backgroundColor: colors.soft,
    paddingVertical: 12,
    flexShrink: 0,
  },
  heading: {
    color: colors.red,
    fontSize: 24,
    fontWeight: '900',
    textAlign: 'center',
  },
  subtitle: {
    color: colors.ink,
    fontSize: 14,
    fontWeight: '800',
    textAlign: 'center',
  },
  media: {
    height: 220,
    width: '100%',
    flexShrink: 0,
    backgroundColor: '#111',
  },
  details: {
    flex: 1,
    minHeight: 0,
  },
  detailsContent: {
    paddingHorizontal: 12,
    paddingTop: 10,
    paddingBottom: 8,
  },
  exerciseName: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '900',
    textAlign: 'center',
    textTransform: 'uppercase',
  },
  timer: {
    color: '#fff',
    fontSize: 42,
    fontWeight: '900',
    textAlign: 'center',
    paddingVertical: 7,
    flexShrink: 0,
  },
  actions: {
    paddingHorizontal: 12,
    flexShrink: 0,
  },
  actionGap: {
    height: 8,
  },
})
