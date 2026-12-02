'use client'
import { useState } from 'react'

export interface DialogView<V> {
  open: boolean
  /** Kept after closing, so the dialog keeps its content while it animates out. */
  view: V | null
  /** Bumped on every open, so each open can mount a fresh body. */
  key: number
  show: (view: V) => void
  close: () => void
  /** Closes only the dialog that was open at this render: a submit that resolves after its dialog
   * was dismissed and another opened leaves the new one alone. */
  closeThis: () => void
}

/** The state of a "one dialog at a time" surface: which view is showing and whether it is open. */
export function useDialogView<V>(): DialogView<V> {
  const [state, setState] = useState<{ open: boolean; view: V | null; key: number }>({
    open: false,
    view: null,
    key: 0,
  })
  const openKey = state.key
  return {
    ...state,
    show: (view) => setState((current) => ({ open: true, view, key: current.key + 1 })),
    close: () => setState((current) => ({ ...current, open: false })),
    closeThis: () =>
      setState((current) => (current.key === openKey ? { ...current, open: false } : current)),
  }
}
