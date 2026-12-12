'use client'
import { EmptyState, Heading } from '@kenmoini/ui'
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
  // SiteLayout never pads its content: the same gutter as its header, in both modes.
  return (
    <SiteFrame content={content}>
      {content === 'fill' ? (
        <Box px={{ base: '4', md: '7' }} py="6" h="full" minH="0" flex="1" overflowY="auto">
          {body}
        </Box>
      ) : (
        <Box px={{ base: '4', md: '7' }} py="6">
          {body}
        </Box>
      )}
    </SiteFrame>
  )
}
