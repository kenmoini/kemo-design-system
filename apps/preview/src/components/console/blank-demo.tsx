'use client'
import { BlankPage } from '@kenmoini/ui'
import { ConsoleFrame } from '@/components/console/console-frame'
import { Box } from '../../../styled-system/jsx'

/** The starter screen inside the console shell; no nav item is current (it is a new page). */
export function BlankDemo({ content = 'page' }: Readonly<{ content?: 'page' | 'fill' }>) {
  const page = (
    <BlankPage
      title="Page title"
      context="One line of context about this page"
      action={{ label: 'Primary action' }}
      emptyAction={{ label: 'Secondary action' }}
    />
  )
  return (
    <ConsoleFrame content={content}>
      {content === 'fill' ? (
        // The console shell's page gutter, which fill mode leaves to the page.
        <Box px={{ base: '4', md: '6' }} py="6" h="full" minH="0" flex="1" overflowY="auto">
          {page}
        </Box>
      ) : (
        page
      )}
    </ConsoleFrame>
  )
}
