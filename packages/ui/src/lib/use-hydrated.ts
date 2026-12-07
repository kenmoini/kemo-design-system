'use client'
import { useSyncExternalStore } from 'react'

const subscribeToNothing = () => () => {}

/**
 * `false` on the server and while hydrating, `true` once the client has taken over, so the server
 * HTML and the first client render agree. Internal: not exported from the root barrel.
 */
export function useHydrated(): boolean {
  return useSyncExternalStore(
    subscribeToNothing,
    () => true,
    () => false,
  )
}
