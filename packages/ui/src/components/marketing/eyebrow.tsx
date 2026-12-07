import type { ComponentProps } from 'react'
import { styled } from '../../../styled-system/jsx'

/** The small uppercase line above a heading (the mockup's `.eyebrow`). Internal to the marketing sections. */
export function Eyebrow(props: ComponentProps<typeof styled.p>) {
  return (
    <styled.p
      textStyle="xs"
      fontWeight="semibold"
      textTransform="uppercase"
      letterSpacing="widest"
      color="fg.subtle"
      {...props}
    />
  )
}
