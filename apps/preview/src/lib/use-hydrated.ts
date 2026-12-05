'use client'
import { useSyncExternalStore } from 'react'

const noSubscription = () => () => {}

/** False on the server and while hydrating, true after: the browser's state is only known then. */
export function useHydrated(): boolean {
  return useSyncExternalStore(
    noSubscription,
    () => true,
    () => false,
  )
}
