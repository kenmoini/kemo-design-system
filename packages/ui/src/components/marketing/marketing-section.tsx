import type { ComponentProps } from 'react'
import { styled } from '../../../styled-system/jsx'
import { SITE_MAX_W } from '../../layouts/site-layout/site-max-w'

export type MarketingSectionProps = ComponentProps<typeof styled.section>

/**
 * The container every marketing section sits in: centred at 72rem with the site header's gutters
 * (`4` below `md`, `7` from `md`) and the standard space above it. Style props override those
 * defaults, so a caller can tighten or drop the space above.
 */
export function MarketingSection(props: MarketingSectionProps) {
  return (
    <styled.section
      maxW={SITE_MAX_W}
      mx="auto"
      px={{ base: '4', md: '7' }}
      mt={{ base: '12', md: '16' }}
      {...props}
    />
  )
}
