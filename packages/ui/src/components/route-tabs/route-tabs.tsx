import type { ReactNode } from 'react'
import type { LinkComponent } from '../../lib/link-component'
import { HostLink } from '../host-link/host-link'
import { TabStripScroller } from '../tab-strip-scroller/tab-strip-scroller'
import { Tabs } from '../ui'

export type RouteTab<Id extends string = string> = { id: Id; label: string }

export type RouteTabsProps<Id extends string = string> = {
  tabs: readonly RouteTab<Id>[]
  /** The tab the route points at; only its content is rendered. */
  activeTab: Id
  /** The URL of each tab. */
  tabHref: (id: Id) => string
  /** The host's link (Next's `Link`, say); defaults to a plain anchor. */
  linkComponent?: LinkComponent
  /** The active tab's content. */
  children: ReactNode
}

/**
 * A strip of tabs with one link per tab, so every tab has its own URL. The route decides the active
 * tab; the strip scrolls sideways when it does not fit.
 */
export function RouteTabs<Id extends string = string>({
  tabs,
  activeTab,
  tabHref,
  linkComponent,
  children,
}: RouteTabsProps<Id>) {
  return (
    /* Arrow keys move focus along the strip; Enter or a click follows the link. */
    <Tabs.Root value={activeTab} activationMode="manual" gap="6">
      {/* The scroller wraps the list so the list's border and indicator are never clipped. */}
      <TabStripScroller activeTab={activeTab}>
        <Tabs.List w="max-content" minW="full">
          {tabs.map((tab) => (
            <Tabs.Trigger key={tab.id} value={tab.id} asChild whiteSpace="nowrap">
              <HostLink as={linkComponent} href={tabHref(tab.id)}>
                {tab.label}
              </HostLink>
            </Tabs.Trigger>
          ))}
          <Tabs.Indicator />
        </Tabs.List>
      </TabStripScroller>
      <Tabs.Content value={activeTab}>{children}</Tabs.Content>
    </Tabs.Root>
  )
}
