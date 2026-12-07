import type { ReactNode } from 'react'
import { cva, cx } from '../../../styled-system/css'
import { styled } from '../../../styled-system/jsx'
import { Heading, Text } from '../ui'
import { MarketingSection } from './marketing-section'

export interface CtaBandProps {
  title: ReactNode
  description?: ReactNode
  /**
   * Nodes (buttons) at the end of the row, in desktop reading order: secondary first, primary last,
   * so the primary sits at the end of the row from `md`. Below `md` they stack full width in
   * reverse, so the last action (the primary) is on top.
   */
  actions?: ReactNode
  /** `night` is the Nightfall gradient, forced dark; `plain` is a bordered surface. */
  tone?: 'night' | 'plain'
}

const band = cva({
  variants: {
    tone: {
      // A translucent white border for outline buttons on the gradient (see `Hero`). Tripwire:
      // theme.test.ts, "outline buttons read the palette variable the night surfaces override";
      // if it fails, fix this.
      night: { bgGradient: 'auth', '--colors-color-palette-outline-border': '{colors.white.a6}' },
      plain: { bg: 'gray.surface.bg', borderWidth: '1px', borderColor: 'border' },
    },
  },
})

/** The closing band: an inset rounded card with an `h2` and a line on the left, actions on the right. */
export function CtaBand({ title, description, actions, tone = 'night' }: CtaBandProps) {
  return (
    <MarketingSection>
      <styled.div
        className={cx(band({ tone }), tone === 'night' && 'dark')}
        color="fg.default"
        borderRadius="l3"
        p={{ base: '6', md: '10' }}
        display="flex"
        flexDirection={{ base: 'column', md: 'row' }}
        alignItems={{ base: 'stretch', md: 'center' }}
        justifyContent="space-between"
        gap={{ base: '5', md: '6' }}
      >
        <styled.div minW="0">
          <Heading
            as="h2"
            textStyle={{ base: '2xl', md: '3xl' }}
            fontWeight="semibold"
            letterSpacing="tight"
          >
            {title}
          </Heading>
          {description ? (
            <Text color="fg.muted" mt="1">
              {description}
            </Text>
          ) : null}
        </styled.div>
        {actions ? (
          <styled.div
            display="flex"
            flexDirection={{ base: 'column-reverse', md: 'row' }}
            alignItems={{ base: 'stretch', md: 'center' }}
            justifyContent="flex-end"
            flexWrap="wrap"
            gap="3"
          >
            {actions}
          </styled.div>
        ) : null}
      </styled.div>
    </MarketingSection>
  )
}
