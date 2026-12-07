import type { ComponentProps } from 'react'
import { Heading } from '../ui'

/** A marketing section's `h2`: `2xl`, `3xl` from `md`, semibold and tight. Internal to the marketing sections. */
export function SectionTitle(props: ComponentProps<typeof Heading>) {
  return (
    <Heading
      as="h2"
      textStyle={{ base: '2xl', md: '3xl' }}
      fontWeight="semibold"
      letterSpacing="tight"
      {...props}
    />
  )
}
