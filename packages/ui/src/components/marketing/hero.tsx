import type { ReactNode } from 'react'
import { cva, cx } from '../../../styled-system/css'
import { styled } from '../../../styled-system/jsx'
import { SiteHeroEnd } from '../../layouts/site-layout'
import { SITE_MAX_W } from '../../layouts/site-layout/site-max-w'
import { Heading, Text } from '../ui'
import { Eyebrow } from './eyebrow'

export interface HeroProps {
  eyebrow?: ReactNode
  /** The page's one `h1`. */
  title: ReactNode
  lede?: ReactNode
  /** Nodes (buttons) laid out in a row; stacked full width on phones. */
  actions?: ReactNode
  /** `night` is the Nightfall gradient, forced dark; `plain` follows the theme. */
  tone?: 'night' | 'plain'
  align?: 'center' | 'start'
  /** Leaves room at the bottom for a `StatsBand overlap` pulled up over the hero. */
  overlap?: boolean
}

// Literal entries so Panda extracts each variant. The top padding adds the layout's
// `--site-header-offset` (the overlay bar's height; undefined outside a `SiteLayout`, hence `0px`).
const hero = cva({
  base: {
    pt: {
      base: 'calc(var(--site-header-offset, 0px) + {spacing.12})',
      md: 'calc(var(--site-header-offset, 0px) + {spacing.16})',
    },
  },
  variants: {
    // Deep enough for an overlapping `StatsBand` to pull up over it, or matching the top padding.
    overlap: {
      true: { pb: { base: '24', md: '32' } },
      false: { pb: { base: '12', md: '16' } },
    },
    tone: {
      // On the gradient an outline button takes a translucent white border: the dark theme's grey
      // one is darker than the gradient and all but disappears. Tripwire: theme.test.ts, "outline
      // buttons read the palette variable the night surfaces override"; if it fails, fix this.
      night: { bgGradient: 'auth', '--colors-color-palette-outline-border': '{colors.white.a6}' },
      plain: { bg: 'canvas' },
    },
  },
})

/** The page opener: eyebrow, `h1`, lede and actions, with the Nightfall gradient to the top edge. */
export function Hero({
  eyebrow,
  title,
  lede,
  actions,
  tone = 'night',
  align = 'center',
  overlap = false,
}: HeroProps) {
  const centered = align === 'center'
  return (
    <styled.div
      className={cx(hero({ tone, overlap }), tone === 'night' && 'dark')}
      color="fg.default"
    >
      <styled.div maxW={SITE_MAX_W} mx="auto" px={{ base: '4', md: '7' }}>
        <styled.div
          display="flex"
          flexDirection="column"
          gap="4"
          alignItems={centered ? 'center' : 'flex-start'}
          textAlign={centered ? 'center' : 'start'}
        >
          {eyebrow ? (
            <Eyebrow color={tone === 'night' ? 'fg.muted' : 'fg.subtle'}>{eyebrow}</Eyebrow>
          ) : null}
          <Heading
            as="h1"
            textStyle={{ base: '3xl', md: '5xl' }}
            fontWeight="semibold"
            letterSpacing="tight"
            maxW="15.5em"
          >
            {title}
          </Heading>
          {lede ? (
            <Text color="fg.muted" textStyle={{ base: 'md', md: 'lg' }} maxW="33em">
              {lede}
            </Text>
          ) : null}
          {actions ? (
            <styled.div
              display="flex"
              flexDirection={{ base: 'column', md: 'row' }}
              alignItems={{ base: 'stretch', md: 'center' }}
              justifyContent={centered ? 'center' : 'flex-start'}
              flexWrap="wrap"
              gap="3"
              w={{ base: 'full', md: 'auto' }}
              mt="2"
            >
              {actions}
            </styled.div>
          ) : null}
        </styled.div>
        {/* Outside the gapped stack: a zero-height marker must not add a gap. */}
        <SiteHeroEnd />
      </styled.div>
    </styled.div>
  )
}
