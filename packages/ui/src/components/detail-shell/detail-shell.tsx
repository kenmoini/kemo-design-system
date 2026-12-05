import type { ReactNode } from 'react'
import { HStack, Stack } from '../../../styled-system/jsx'
import type { LinkComponent } from '../../lib/link-component'
import { Crumbs } from '../crumbs/crumbs'
import { RouteTabs, type RouteTab } from '../route-tabs/route-tabs'
import { Heading, Text } from '../ui'

export type DetailShellProps<Id extends string = string> = {
  /** Up the tree to the page, e.g. Deployments › checkout-api. Items with an `href` are links; the
   * last item is the current page. */
  breadcrumb: { label: string; href?: string }[]
  title: string
  /** Shown beside the title, e.g. a status badge. */
  badge?: ReactNode
  /** The muted line under the title. */
  context?: ReactNode
  /** The header's buttons; they wrap on narrow screens. */
  actions?: ReactNode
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
 * A detail page: a breadcrumb, the title with an optional badge, a context line, the actions, and a
 * strip of tabs, one link per tab so every tab has its own URL. The route decides the active tab;
 * only its content (`children`) renders. Kind-free: any page of this shape composes it.
 */
export function DetailShell<Id extends string = string>({
  breadcrumb,
  title,
  badge,
  context,
  actions,
  tabs,
  activeTab,
  tabHref,
  linkComponent,
  children,
}: DetailShellProps<Id>) {
  return (
    <Stack gap="6">
      <Crumbs items={breadcrumb} linkComponent={linkComponent} wrap />

      <HStack justify="space-between" alignItems="flex-start" flexWrap="wrap" gap="4">
        <Stack gap="1" minW="0">
          <Heading
            as="h1"
            textStyle="2xl"
            fontWeight="semibold"
            letterSpacing="tight"
            display="flex"
            alignItems="center"
            flexWrap="wrap"
            columnGap="3"
            rowGap="1"
            wordBreak="break-word"
          >
            {title}
            {/* The space keeps the badge a separate word in the heading's accessible name. */}
            {badge ? ' ' : null}
            {badge}
          </Heading>
          <Text as="div" textStyle="sm" color="fg.muted">
            {context}
          </Text>
        </Stack>
        {actions ? (
          <HStack gap="2" flexWrap="wrap">
            {actions}
          </HStack>
        ) : null}
      </HStack>

      <RouteTabs tabs={tabs} activeTab={activeTab} tabHref={tabHref} linkComponent={linkComponent}>
        {children}
      </RouteTabs>
    </Stack>
  )
}
