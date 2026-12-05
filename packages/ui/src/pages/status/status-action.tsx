'use client'
import { ActionButton } from '../../components/link-button'
import type { LinkComponent } from '../../lib/link-component'
import type { StatusAction } from './types'

export interface StatusActionButtonProps {
  action: StatusAction
  index: number
  linkComponent?: LinkComponent
}

/** One status-page action: a link when it has an `href`, else a button (inert without `onSelect`). */
export function StatusActionButton({ action, index, linkComponent }: StatusActionButtonProps) {
  const variant = action.variant ?? (index === 0 ? 'solid' : 'plain')
  return <ActionButton action={action} variant={variant} linkComponent={linkComponent} />
}
