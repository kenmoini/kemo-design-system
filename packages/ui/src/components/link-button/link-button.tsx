import { Button, type ButtonProps } from '../ui'
import { HostLink } from '../host-link/host-link'
import type { LinkComponent } from '../../lib/link-component'

export type LinkButtonProps = Omit<ButtonProps, 'asChild'> & {
  href: string
  linkComponent?: LinkComponent
}

/**
 * A link styled as a button. Without a host link it is a bare `<a>`: Park's `Link` recipe would add
 * its own classes (underline, radius, weight), which override the button's.
 */
export function LinkButton({ href, linkComponent, children, ...rest }: LinkButtonProps) {
  return (
    <Button asChild {...rest}>
      <HostLink as={linkComponent} href={href}>
        {children}
      </HostLink>
    </Button>
  )
}

export type ButtonAction = { label: string; href?: string; onSelect?: () => void }

export type ActionButtonProps = Omit<ButtonProps, 'asChild' | 'children' | 'onClick'> & {
  action: ButtonAction
  linkComponent?: LinkComponent
}

/** A `LinkButton` when the action has an `href`, otherwise a button (inert without `onSelect`). */
export function ActionButton({ action, linkComponent, ...rest }: ActionButtonProps) {
  if (action.href !== undefined) {
    return (
      <LinkButton href={action.href} linkComponent={linkComponent} {...rest}>
        {action.label}
      </LinkButton>
    )
  }
  return (
    <Button type="button" onClick={action.onSelect} {...rest}>
      {action.label}
    </Button>
  )
}
