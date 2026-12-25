import { useEffect, useState } from 'react'
import { getAuthenticatedState, subscribeAuthenticatedState } from './auth-state'

export function useAuthenticated() {
  const [authenticated, setAuthenticated] = useState(getAuthenticatedState() === true)
  useEffect(() => subscribeAuthenticatedState(setAuthenticated), [])
  return authenticated
}
