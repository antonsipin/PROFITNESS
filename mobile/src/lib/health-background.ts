import AsyncStorage from '@react-native-async-storage/async-storage'
import * as BackgroundTask from 'expo-background-task'
import * as TaskManager from 'expo-task-manager'
import { Platform } from 'react-native'
import { readHealthSteps } from './health-data'

const TASK_NAME = 'profitness-health-step-sync'
export const HEALTH_STEPS_STORAGE_KEY = 'profitness.health.steps.today'

TaskManager.defineTask(TASK_NAME, async () => {
  try {
    const result = await readHealthSteps()
    if (result) await AsyncStorage.setItem(HEALTH_STEPS_STORAGE_KEY, JSON.stringify({ steps: result.steps, date: new Date().toDateString() }))
    return result ? BackgroundTask.BackgroundTaskResult.Success : BackgroundTask.BackgroundTaskResult.Failed
  } catch {
    return BackgroundTask.BackgroundTaskResult.Failed
  }
})

export async function enableHealthBackgroundSync() {
  if (Platform.OS === 'ios') {
    const healthKit = await import('@kingstinct/react-native-healthkit')
    await healthKit.configureBackgroundTypes(['HKQuantityTypeIdentifierStepCount'], healthKit.UpdateFrequency.hourly)
  }
  if (Platform.OS === 'android') {
    const healthConnect = await import('react-native-health-connect')
    const initialized = await healthConnect.initialize()
    if (initialized) {
      const granted = await healthConnect.getGrantedPermissions()
      if (!granted.some((item) => item.recordType === 'BackgroundAccessPermission')) {
        await healthConnect.requestPermission([{ accessType: 'read', recordType: 'BackgroundAccessPermission' }])
      }
    }
  }
  const registered = await TaskManager.isTaskRegisteredAsync(TASK_NAME)
  if (!registered) await BackgroundTask.registerTaskAsync(TASK_NAME, { minimumInterval: 60 })
}
