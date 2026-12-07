import type { ReactNode } from 'react'
import { styled } from '../../../styled-system/jsx'

export interface TestimonialProps {
  quote: string
  name: string
  role?: string
  /** Any node; the page passes a `UserAvatar`. */
  avatar?: ReactNode
}

/** One card: the quote in large type, with the person beside it (below on phones). */
export function Testimonial({ quote, name, role, avatar }: TestimonialProps) {
  return (
    <styled.figure
      m="0"
      display="grid"
      gridTemplateColumns={{ base: '1fr', md: '1fr auto' }}
      gap={{ base: '3', md: '6' }}
      alignItems="center"
      bg="gray.surface.bg"
      borderWidth="1px"
      borderColor="border"
      borderRadius="l3"
      p={{ base: '5', md: '8' }}
    >
      <styled.blockquote
        m="0"
        textStyle={{ base: 'xl', md: '2xl' }}
        fontWeight="medium"
        letterSpacing="tight"
      >
        {quote}
      </styled.blockquote>
      <styled.figcaption display="flex" alignItems="center" gap="3">
        {avatar}
        <styled.span display="block">
          <styled.b display="block" textStyle="md" fontWeight="semibold">
            {name}
          </styled.b>
          {role ? (
            <styled.span display="block" textStyle="sm" color="fg.subtle">
              {role}
            </styled.span>
          ) : null}
        </styled.span>
      </styled.figcaption>
    </styled.figure>
  )
}
