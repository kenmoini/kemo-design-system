import { HStack, Stack } from '../../../styled-system/jsx'
import { Heading, Text } from '../../components/ui'
import { Crumbs } from '../../components/crumbs/crumbs'
import { RouteTabs } from '../../components/route-tabs/route-tabs'
import { StatusBadge } from '../../components/status-badge'
import type { ResourceDetailShellProps } from './types'

/**
 * The detail page of any Kubernetes resource: a breadcrumb, the name with its status, a context line,
 * the actions, and a strip of tabs, one link per tab so every tab has its own URL. The route decides
 * the active tab; only its content (`children`) renders. Kind-agnostic: a Deployment, a Gateway or
 * a CRD page passes its own tabs, actions and overview.
 */
export function ResourceDetailShell({
  breadcrumb,
  name,
  status,
  context,
  actions,
  tabs,
  activeTab,
  tabHref,
  linkComponent,
  children,
}: ResourceDetailShellProps) {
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
            {name}
            {/* The space keeps the badge a separate word in the heading's accessible name. */}
            {status ? ' ' : null}
            {status ? <StatusBadge {...status} /> : null}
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
