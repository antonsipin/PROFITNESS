let authenticated: boolean | null = null
const listeners = new Set<(value: boolean) => void>()

export function getAuthenticatedState() {
  return authenticated
}

export function setAuthenticatedState(value: boolean) {
  authenticated = value
  listeners.forEach((listener) => listener(value))
}

export function subscribeAuthenticatedState(listener: (value: boolean) => void) {
  listeners.add(listener)
  return () => { listeners.delete(listener) }
}
