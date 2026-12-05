'use client'
import { EmptyState, Heading } from '@kemo/ui'
import { SiteFrame } from '@/components/site/site-frame'
import { Box, Stack } from '../../../styled-system/jsx'

/** The starter screen inside the standalone site chrome. */
export function SiteBlankDemo({ content = 'page' }: Readonly<{ content?: 'page' | 'fill' }>) {
  const body = (
    <Stack gap="6">
      <Heading as="h1" textStyle="2xl">
        Page title
      </Heading>
      <EmptyState message="Nothing here yet. Replace this area with your content." minH="60" />
    </Stack>
  )
  return (
    <SiteFrame content={content}>
      {content === 'fill' ? (
        <Box p="6" h="full" minH="0" flex="1" overflowY="auto">
          {body}
        </Box>
      ) : (
        body
      )}
    </SiteFrame>
  )
}
