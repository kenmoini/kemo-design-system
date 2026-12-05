import type { ComponentProps } from 'react'
import { Button, type ButtonProps } from '../ui'
import { HostLink } from '../host-link/host-link'
import type { LinkComponent } from '../../lib/link-component'

/** The anchor's own attributes a link button forwards to it. */
type AnchorProps = Pick<ComponentProps<'a'>, 'target' | 'rel' | 'download'>

export type LinkButtonProps = Omit<ButtonProps, 'asChild' | 'disabled' | 'loading' | 'type'> &
  AnchorProps & {
    href: string
    linkComponent?: LinkComponent
  }

/**
 * A link styled as a button. Without a host link it is a bare `<a>`: Park's `Link` recipe would add
 * its own classes (underline, radius, weight), which override the button's.
 */
export function LinkButton({
  href,
  linkComponent,
  target,
  rel,
  download,
  children,
  ...rest
}: LinkButtonProps) {
  return (
    <Button asChild {...rest}>
      <HostLink as={linkComponent} href={href} target={target} rel={rel} download={download}>
        {children}
      </HostLink>
    </Button>
  )
}

export type ButtonAction = { label: string; href?: string; onSelect?: () => void }

export type ActionButtonProps = Omit<ButtonProps, 'asChild' | 'children' | 'onClick'> &
  AnchorProps & {
    action: ButtonAction
    linkComponent?: LinkComponent
  }

/**
 * A `LinkButton` when the action has an `href`, otherwise a button (inert without `onSelect`). The
 * anchor props reach only the link; `disabled`, `loading` and `type` only the button.
 */
export function ActionButton({
  action,
  linkComponent,
  target,
  rel,
  download,
  disabled,
  loading,
  type = 'button',
  ...rest
}: ActionButtonProps) {
  if (action.href !== undefined) {
    return (
      <LinkButton
        href={action.href}
        linkComponent={linkComponent}
        target={target}
        rel={rel}
        download={download}
        {...rest}
      >
        {action.label}
      </LinkButton>
    )
  }
  return (
    <Button type={type} disabled={disabled} loading={loading} onClick={action.onSelect} {...rest}>
      {action.label}
    </Button>
  )
}
