import type { ReactNode } from 'react'
import { Stack } from '../../../styled-system/jsx'
import { RouteTabs } from '../../components/route-tabs/route-tabs'
import { PageHeader } from '../../layouts/app-shell'
import type { LinkComponent } from '../../lib/link-component'
import { accessTabs } from './access-tabs'
import type { AccessTabId } from './types'

export interface AccessPageProps {
  /** The tab the route points at; only its content is rendered. */
  activeTab: AccessTabId
  /** The URL of each tab, e.g. "/access" for the overview and "/access/{id}" for the rest. */
  tabHref: (tab: AccessTabId) => string
  /** The host's link (Next's `Link`, say); defaults to a plain anchor. */
  linkComponent?: LinkComponent
  title?: string
  description?: string
  /** The active tab's content. */
  children: ReactNode
}

/**
 * The Access console page: a header and a strip of tabs, one link per tab so every tab has its own
 * URL. The route decides the active tab; the strip scrolls sideways when it does not fit.
 */
export function AccessPage({
  activeTab,
  tabHref,
  linkComponent,
  title = 'Access',
  description = 'Users, groups, roles and how people sign in',
  children,
}: AccessPageProps) {
  return (
    <Stack gap="6">
      <PageHeader title={title} context={description} />
      <RouteTabs
        tabs={accessTabs}
        activeTab={activeTab}
        tabHref={tabHref}
        linkComponent={linkComponent}
      >
        {children}
      </RouteTabs>
    </Stack>
  )
}
