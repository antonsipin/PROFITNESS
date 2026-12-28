import * as Location from 'expo-location'
import * as TaskManager from 'expo-task-manager'
import { appendRunLocations } from './run-route-storage'
import { RUN_ROUTES_TEXT } from '../text.constants'

export const RUN_LOCATION_TASK = 'profitness-run-location-updates'

TaskManager.defineTask<{ locations: Location.LocationObject[] }>(RUN_LOCATION_TASK, async ({ data, error }) => {
  if (error || !data || !('locations' in data)) return
  try {
    await appendRunLocations(data.locations)
  } catch {
    // The next location batch will retry against the last persisted route point.
  }
})

export async function startRunLocationUpdates() {
  await Location.startLocationUpdatesAsync(RUN_LOCATION_TASK, {
    accuracy: Location.Accuracy.BestForNavigation,
    distanceInterval: 3,
    timeInterval: 1000,
    activityType: Location.ActivityType.Fitness,
    pausesUpdatesAutomatically: false,
    showsBackgroundLocationIndicator: true,
    foregroundService: {
      notificationTitle: RUN_ROUTES_TEXT.locationServiceTitle,
      notificationBody: RUN_ROUTES_TEXT.locationServiceBody,
      notificationColor: '#e51b23',
      killServiceOnDestroy: false,
    },
  })
}
