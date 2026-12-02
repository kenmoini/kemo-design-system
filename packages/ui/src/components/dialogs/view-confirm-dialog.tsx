'use client'
import type { ReactNode } from 'react'
import { ConfirmDialog } from './confirm-dialog'

export interface Confirmation {
  title: string
  description: ReactNode
  confirmLabel: string
  tone: 'danger' | 'default'
  onConfirm: () => void
}

/** `ConfirmDialog` for a "one dialog at a time" view: open while `open` and a confirmation is given. */
export function ViewConfirmDialog({
  open,
  confirmation,
  onClose,
  finalFocusEl,
}: {
  open: boolean
  /** The confirm view, or null when the current view is another kind. */
  confirmation: Confirmation | null
  onClose: () => void
  finalFocusEl?: () => HTMLElement | null
}) {
  return (
    <ConfirmDialog
      open={open && confirmation !== null}
      onOpenChange={(next) => {
        if (!next) onClose()
      }}
      title={confirmation?.title ?? ''}
      description={confirmation?.description ?? ''}
      confirmLabel={confirmation?.confirmLabel ?? ''}
      tone={confirmation?.tone ?? 'default'}
      finalFocusEl={finalFocusEl}
      onConfirm={() => confirmation?.onConfirm()}
    />
  )
}
