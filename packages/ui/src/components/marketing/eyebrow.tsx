import type { ComponentProps } from 'react'
import { styled } from '../../../styled-system/jsx'

/**
 * The small uppercase line above a heading (the mockup's `.eyebrow`). Internal to the marketing sections.
 * `fg.muted`, not the mockup's paler grey: at `xs` it needs 4.5:1 (the owner's decision, 2026-12-07).
 */
export function Eyebrow(props: ComponentProps<typeof styled.p>) {
  return (
    <styled.p
      textStyle="xs"
      fontWeight="semibold"
      textTransform="uppercase"
      letterSpacing="widest"
      color="fg.muted"
      {...props}
    />
  )
}
