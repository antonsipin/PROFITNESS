import { Platform } from 'react-native'

export type HealthSummary = {
  heartRate: number | null
  sleepMinutes: number | null
  workouts: number
  source: 'healthkit' | 'health-connect' | null
}

function todayRange() {
  const start = new Date()
  start.setHours(0, 0, 0, 0)
  return { start, end: new Date() }
}

export async function readHealthSteps(requestPermissions = false): Promise<{ steps: number; source: 'healthkit' | 'health-connect' } | null> {
  const { start, end } = todayRange()
  if (Platform.OS === 'ios') {
    const healthKit = await import('@kingstinct/react-native-healthkit')
    if (!await healthKit.isHealthDataAvailableAsync()) return null
    if (requestPermissions && !await healthKit.requestAuthorization({ toRead: ['HKQuantityTypeIdentifierStepCount'] })) return null
    const samples = await healthKit.queryQuantitySamples('HKQuantityTypeIdentifierStepCount', {
      filter: { date: { startDate: start, endDate: end } }, limit: 0, unit: 'count',
    })
    return { steps: samples.reduce((total, sample) => total + Math.max(0, sample.quantity), 0), source: 'healthkit' }
  }
  if (Platform.OS === 'android') {
    const healthConnect = await import('react-native-health-connect')
    if (!await healthConnect.initialize()) return null
    const granted = await healthConnect.getGrantedPermissions()
    if (!granted.some((permission) => permission.accessType === 'read' && permission.recordType === 'Steps')) {
      if (!requestPermissions) return null
      const permissions = await healthConnect.requestPermission([{ accessType: 'read', recordType: 'Steps' }])
      if (!permissions.some((permission) => permission.accessType === 'read' && permission.recordType === 'Steps')) return null
    }
    const aggregate = await healthConnect.aggregateRecord({
      recordType: 'Steps',
      timeRangeFilter: { operator: 'between', startTime: start.toISOString(), endTime: end.toISOString() },
    })
    return { steps: Math.max(0, aggregate.COUNT_TOTAL ?? 0), source: 'health-connect' }
  }
  return null
}

export async function readHealthSummary(requestPermissions = false): Promise<HealthSummary> {
  const { start, end } = todayRange()
  const sleepStart = new Date(start.getTime() - 18 * 60 * 60 * 1000)
  const empty: HealthSummary = { heartRate: null, sleepMinutes: null, workouts: 0, source: null }
  try {
    if (Platform.OS === 'ios') {
      const healthKit = await import('@kingstinct/react-native-healthkit')
      if (!await healthKit.isHealthDataAvailableAsync()) return empty
      if (requestPermissions) await healthKit.requestAuthorization({
        toRead: ['HKQuantityTypeIdentifierHeartRate', 'HKCategoryTypeIdentifierSleepAnalysis', 'HKWorkoutTypeIdentifier'],
      })
      const [heartRates, sleep, workouts] = await Promise.all([
        healthKit.queryQuantitySamples('HKQuantityTypeIdentifierHeartRate', { filter: { date: { startDate: start, endDate: end } }, limit: 0, unit: 'count/min' }),
        healthKit.queryCategorySamples('HKCategoryTypeIdentifierSleepAnalysis', { filter: { date: { startDate: sleepStart, endDate: end } }, limit: 0 }),
        healthKit.queryWorkoutSamples({ filter: { date: { startDate: start, endDate: end } }, limit: 0 }),
      ])
      const average = heartRates.length ? Math.round(heartRates.reduce((sum, item) => sum + item.quantity, 0) / heartRates.length) : null
      const sleepMinutes = sleep.reduce((sum, item) => sum + Math.max(0, item.endDate.getTime() - item.startDate.getTime()) / 60_000, 0)
      return { heartRate: average, sleepMinutes: sleepMinutes ? Math.round(sleepMinutes) : null, workouts: workouts.length, source: 'healthkit' }
    }
    if (Platform.OS === 'android') {
      const healthConnect = await import('react-native-health-connect')
      if (!await healthConnect.initialize()) return empty
      const records = ['HeartRate', 'SleepSession', 'ExerciseSession'] as const
      const existing = await healthConnect.getGrantedPermissions()
      const requested = records.filter((recordType) => existing.some((item) => item.accessType === 'read' && item.recordType === recordType))
      if (requestPermissions) {
        const missing = records.filter((recordType) => !requested.includes(recordType))
        if (missing.length) await healthConnect.requestPermission(missing.map((recordType) => ({ accessType: 'read' as const, recordType })))
      }
      const granted = await healthConnect.getGrantedPermissions()
      const readable = records.filter((recordType) => granted.some((item) => item.accessType === 'read' && item.recordType === recordType))
      const timeRangeFilter = { operator: 'between' as const, startTime: start.toISOString(), endTime: end.toISOString() }
      const sleepRangeFilter = { ...timeRangeFilter, startTime: sleepStart.toISOString() }
      const [heartRateRecords, sleepResult, exerciseResult] = await Promise.all([
        readable.includes('HeartRate') ? healthConnect.readRecords('HeartRate', { timeRangeFilter, pageSize: 1000 }) : Promise.resolve({ records: [] }),
        readable.includes('SleepSession') ? healthConnect.readRecords('SleepSession', { timeRangeFilter: sleepRangeFilter, pageSize: 1000 }) : Promise.resolve({ records: [] }),
        readable.includes('ExerciseSession') ? healthConnect.readRecords('ExerciseSession', { timeRangeFilter, pageSize: 1000 }) : Promise.resolve({ records: [] }),
      ])
      const heartRates = heartRateRecords.records.flatMap((record) => record.samples.map((sample) => sample.beatsPerMinute))
      const sleepRecords = sleepResult.records
      const sleepMinutes = sleepRecords.reduce((sum, item) => sum + Math.max(0, new Date(item.endTime).getTime() - new Date(item.startTime).getTime()) / 60_000, 0)
      return {
        heartRate: heartRates.length ? Math.round(heartRates.reduce((sum, value) => sum + value, 0) / heartRates.length) : null,
        sleepMinutes: sleepMinutes ? Math.round(sleepMinutes) : null,
        workouts: exerciseResult.records.length,
        source: readable.length ? 'health-connect' : null,
      }
    }
  } catch {
    return empty
  }
  return empty
}
