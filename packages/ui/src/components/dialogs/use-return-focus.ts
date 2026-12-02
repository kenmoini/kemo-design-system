'use client'
import { type FocusEvent, type RefObject, useRef } from 'react'

/**
 * Focus return for a region that opens dialogs: a dialog hands focus back to what had it before;
 * when that is gone (the row just deleted), to the region itself rather than to the page.
 */
export function useReturnFocus(): {
  /** Spread on the region element (a `Box`); the caller adds `role`, `aria-label`, `outline`. */
  regionProps: {
    ref: RefObject<HTMLDivElement | null>
    tabIndex: -1
    onFocus: (event: FocusEvent<HTMLElement>) => void
  }
  /** For a dialog's `finalFocusEl`: what last had focus in the region, or the region when that is gone. */
  returnFocus: () => HTMLElement | null
} {
  const regionRef = useRef<HTMLDivElement>(null)
  const lastFocusRef = useRef<HTMLElement | null>(null)
  return {
    regionProps: {
      ref: regionRef,
      tabIndex: -1,
      onFocus: (event) => {
        lastFocusRef.current = event.target
      },
    },
    returnFocus: () => {
      const last = lastFocusRef.current
      return last?.isConnected ? last : regionRef.current
    },
  }
}
