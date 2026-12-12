'use client'

import { Heading, OnThisPage, RouteTabs, Text } from '@kenmoini/ui'
import NextLink from 'next/link'
import type { ReactNode } from 'react'
import { componentGroups, sectionId } from '@/lib/component-groups'
import { Box, Stack } from '../../../styled-system/jsx'

const tabs = componentGroups.map((group) => ({ id: group.id, label: group.tab }))
const tabHref = (id: string) => '/components/' + id

/**
 * The frame of a component reference page: the `h1`, the tab strip over the nine groups, the
 * sections, and from `lg` up the "On this page" rail. The bottom padding keeps the last section
 * clear of the floating preview-panel button.
 */
export function ReferenceShell({
  group,
  children,
}: Readonly<{ group: string; children: ReactNode }>) {
  const current = componentGroups.find((entry) => entry.id === group)
  const items = (current?.sections ?? []).map((entry) => ({
    id: sectionId(entry.title),
    text: entry.title,
    level: 2 as const,
  }))
  return (
    <Box
      as="main"
      display="flex"
      gap="10"
      maxWidth="6xl"
      marginInline="auto"
      paddingInline="6"
      paddingTop="10"
      paddingBottom="24"
    >
      <Stack gap="8" flex="1" minWidth="0" maxWidth="4xl">
        <Stack gap="2">
          <Heading as="h1" textStyle="4xl">
            Components
          </Heading>
          <Text color="fg.muted">Every Park UI component in the design system, by group</Text>
        </Stack>
        <Box data-testid="component-tabs" display="contents">
          <RouteTabs tabs={tabs} activeTab={group} tabHref={tabHref} linkComponent={NextLink}>
            <Stack gap="12" paddingTop="6">
              {children}
            </Stack>
          </RouteTabs>
        </Box>
      </Stack>
      <Box display={{ base: 'none', lg: 'block' }} flexShrink="0" width="44">
        <Box position="sticky" top="6">
          <OnThisPage items={items} />
        </Box>
      </Box>
    </Box>
  )
}
