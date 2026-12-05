import { DetailShell } from '../../components/detail-shell/detail-shell'
import { StatusBadge } from '../../components/status-badge'
import type { ResourceDetailShellProps } from './types'

/**
 * The detail page of any Kubernetes resource: a breadcrumb, the name with its status, a context line,
 * the actions, and a strip of tabs, one link per tab so every tab has its own URL. The route decides
 * the active tab; only its content (`children`) renders. Kind-agnostic: a Deployment, a Gateway or
 * a CRD page passes its own tabs, actions and overview.
 */
export function ResourceDetailShell({ name, status, ...rest }: ResourceDetailShellProps) {
  return (
    <DetailShell title={name} badge={status ? <StatusBadge {...status} /> : undefined} {...rest} />
  )
}
