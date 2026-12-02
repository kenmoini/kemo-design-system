import type { ReactNode } from 'react'
import type { LinkComponent } from '../../lib/link-component'

export type { LinkComponent } from '../../lib/link-component'

/** An identity provider offered as a single sign-on button. */
export interface AuthProvider {
  id: string
  label: string
  icon?: ReactNode
  onSelect: () => void
}

/** Props every auth page shares: the layout slots for `AuthLayout` and a link component. */
export interface AuthShellProps {
  logo?: ReactNode
  brand: string
  footer?: ReactNode
  linkComponent?: LinkComponent
}
