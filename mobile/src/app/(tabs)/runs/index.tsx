import { ScrollView, Text, Pressable, View } from 'react-native'
import { Lucide } from '@react-native-vector-icons/lucide'
import { Page } from '../../../components/ui/page/page'
import { RUN_ROUTES_TEXT } from '../../../text.constants'
import { formatDistance, formatDuration, getRoutePreviewSegments } from '../../../lib/run-route-utils'
import { useRunTracker } from '../../../lib/use-run-tracker'
import { routeSegmentStyle, runStyles as styles } from './index.styles'

export default function RunRoutesScreen() {
  const tracker = useRunTracker()
  const isRunning = tracker.activeRun !== null

  return <Page><ScrollView contentContainerStyle={styles.scroll}>
    <View style={styles.content}>
      <View style={styles.intro}>
        <Text style={styles.title}>{RUN_ROUTES_TEXT.title}</Text>
        <Text style={styles.description}>{RUN_ROUTES_TEXT.description}</Text>
      </View>
      <View style={styles.card}>
        <View style={styles.metrics}>
          <View style={styles.metric}><Text style={styles.metricLabel}>{RUN_ROUTES_TEXT.distance}</Text><Text style={styles.metricValue}>{formatDistance(tracker.distance)}</Text></View>
          <View style={styles.metric}><Text style={styles.metricLabel}>{RUN_ROUTES_TEXT.duration}</Text><Text style={styles.metricValue}>{formatDuration(tracker.duration)}</Text></View>
        </View>
        <Text style={styles.note}>{isRunning ? RUN_ROUTES_TEXT.running : RUN_ROUTES_TEXT.backgroundNote}</Text>
        {!!tracker.error && <Text style={styles.error}>{tracker.error === 'permission' ? RUN_ROUTES_TEXT.permissionDenied : RUN_ROUTES_TEXT.locationUnavailable}</Text>}
        <Pressable accessibilityRole="button" disabled={tracker.busy} onPress={() => isRunning ? void tracker.stop() : void tracker.start()} style={[styles.button, tracker.busy && styles.buttonDisabled]}>
          <Text style={styles.buttonText}>{tracker.busy ? RUN_ROUTES_TEXT.starting : isRunning ? RUN_ROUTES_TEXT.stop : RUN_ROUTES_TEXT.start}</Text>
        </Pressable>
      </View>
      <View style={styles.card}>
        <View style={styles.metrics}><Lucide name="map" size={18} color="#e51b23" /><Text style={styles.heading}>{RUN_ROUTES_TEXT.history}</Text></View>
        {tracker.history.length === 0 ? <Text style={styles.empty}>{RUN_ROUTES_TEXT.empty}</Text> : tracker.history.map((route) => <View key={route.id} style={styles.routeCard}>
          <Text style={styles.routeDate}>{RUN_ROUTES_TEXT.date(route.startedAt)}</Text>
          <Text style={styles.routeDetails}>{formatDistance(route.distanceMeters)} · {formatDuration(route.endedAt - route.startedAt)}</Text>
          <Text style={styles.routeDetails}>{RUN_ROUTES_TEXT.points(route.points.length)}</Text>
          <View style={styles.routePreview}>{getRoutePreviewSegments(route.points).map((segment, index) => <View key={`${route.id}-${index}`} style={[styles.routeLine, routeSegmentStyle(segment)]} />)}</View>
        </View>)}
      </View>
    </View>
  </ScrollView></Page>
}
