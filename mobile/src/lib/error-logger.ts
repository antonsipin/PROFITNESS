import { File, Paths } from 'expo-file-system'
import { Platform } from 'react-native'

const LOG_FILE_NAME = 'error-logs.jsonl'
const MAX_LOG_LENGTH = 250_000
const RETAINED_LOG_LENGTH = 180_000

export const errorLogFile = new File(Paths.document, LOG_FILE_NAME)

type ErrorDetails = Record<string, string | number | boolean | null | undefined>
type LogEntry = {
  timestamp: string
  source: string
  message: string
  stack?: string
  details?: ErrorDetails
}

function toError(value: unknown): Error {
  if (value instanceof Error) return value
  return new Error(typeof value === 'string' ? value : JSON.stringify(value) ?? String(value))
}

function safeDetails(details?: ErrorDetails): ErrorDetails | undefined {
  if (!details) return undefined
  return Object.fromEntries(
    Object.entries(details).map(([key, value]) => [
      key,
      typeof value === 'string' ? value.replace(/([?&](?:token|password|secret|authorization)=)[^&\s]*/gi, '$1[REDACTED]').slice(0, 500) : value,
    ]),
  )
}

let writes = Promise.resolve()
let globalLoggingInstalled = false

export function logError(source: string, error: unknown, details?: ErrorDetails): Promise<void> {
  const value = toError(error)
  const entry: LogEntry = {
    timestamp: new Date().toISOString(),
    source: source.slice(0, 80),
    message: value.message.slice(0, 2_000),
    ...(value.stack ? { stack: value.stack.slice(0, 8_000) } : {}),
    ...(details ? { details: safeDetails(details) } : {}),
  }
  const line = `${JSON.stringify(entry)}\n`

  writes = writes.then(async () => {
    try {
      if (Platform.OS === 'web') {
        const existing = globalThis.localStorage?.getItem(LOG_FILE_NAME) ?? ''
        globalThis.localStorage?.setItem(LOG_FILE_NAME, `${existing}${line}`.slice(-MAX_LOG_LENGTH))
        return
      }

      if (!errorLogFile.exists) errorLogFile.create({ intermediates: true })
      const existing = await errorLogFile.text().catch(() => '')
      const combined = `${existing}${line}`
      await errorLogFile.write(combined.length > MAX_LOG_LENGTH ? combined.slice(-RETAINED_LOG_LENGTH) : combined)
    } catch (loggingError) {
      // Do not throw from the logger or cause a recursive error-reporting loop.
      console.warn('Could not write the local error log', loggingError)
    }
  })
  return writes
}

export async function readErrorLog(): Promise<string> {
  await writes
  if (Platform.OS === 'web') return globalThis.localStorage?.getItem(LOG_FILE_NAME) ?? ''
  if (!errorLogFile.exists) return ''
  return errorLogFile.text()
}

export async function clearErrorLog(): Promise<void> {
  await writes
  if (Platform.OS === 'web') {
    globalThis.localStorage?.removeItem(LOG_FILE_NAME)
  } else if (errorLogFile.exists) {
    errorLogFile.delete()
  }
}

type ErrorHandler = (error: unknown, isFatal: boolean) => void
type ErrorUtilsLike = { getGlobalHandler: () => ErrorHandler; setGlobalHandler: (handler: ErrorHandler) => void }

export function installGlobalErrorLogging() {
  if (globalLoggingInstalled) return
  globalLoggingInstalled = true

  const runtime = globalThis as typeof globalThis & { ErrorUtils?: ErrorUtilsLike }
  const errorUtils = runtime.ErrorUtils
  if (errorUtils) {
    const originalHandler = errorUtils.getGlobalHandler()
    errorUtils.setGlobalHandler((error, isFatal) => {
      void logError('global', error, { fatal: isFatal })
      originalHandler(error, isFatal)
    })
  }

  if (Platform.OS === 'web' && typeof globalThis.addEventListener === 'function') {
    globalThis.addEventListener('error', (event) => {
      void logError('window', event.error ?? event.message)
    })
    globalThis.addEventListener('unhandledrejection', (event) => {
      void logError('unhandled-rejection', event.reason)
    })
  }
}
