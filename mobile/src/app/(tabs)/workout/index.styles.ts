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
    paddingBottom: 10,
  },
  panelImage: {
    opacity: 0.55,
  },
  panelShade: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(0,0,0,0.42)',
  },
  header: {
    backgroundColor: colors.soft,
    paddingVertical: 12,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    flexShrink: 0,
  },
  backButton: {
    minWidth: 82,
    minHeight: 42,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  backText: {
    color: colors.ink,
    fontSize: 12,
    fontWeight: '800',
  },
  headerTitle: {
    flex: 1,
    alignItems: 'center',
    paddingRight: 82,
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
    marginTop: 15,
    flexShrink: 0,
    backgroundColor: colors.bg,
  },
  details: {
    flex: 1,
    minHeight: 0,
    paddingHorizontal: 12,
    paddingTop: 10,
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
    textShadowColor: 'rgba(0,0,0,0.8)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 4,
  },
  timerContainer: {
    flex: 1,
    justifyContent: 'center',
    paddingBottom: 10,
  },
  actions: {
    paddingHorizontal: 12,
    flexShrink: 0,
  },
  actionGap: {
    height: 8,
  },
})
