'use client'
import { useEffect, useRef, useState, type ReactNode, type RefObject } from 'react'
import { cva, cx } from '../../../styled-system/css'
import { styled } from '../../../styled-system/jsx'
import { NIGHT_MODE, nightOutline, nightText } from '../../lib/night'
import { SITE_MAX_W } from './site-max-w'

type SiteHeaderMode = 'static' | 'sticky' | 'overlay'

/** What `SiteHeroEnd` renders. The clear look's selector below spells it out too. */
const HERO_END = '[data-site-hero-end]'

// The observer's root is the viewport cut at the top by the bar and stretched far below it, so a hero
// end anywhere under the bar intersects and one above it does not. A jump straight from below the
// viewport to above the bar (a hash link from the top) then still crosses an edge and reports.
const BELOW_THE_FOLD = '100000px'

const bar = cva({
  variants: {
    pinned: {
      true: {
        position: 'sticky',
        top: '0',
        zIndex: 'sticky',
        _motionSafe: {
          transitionProperty: 'background-color, border-color, box-shadow',
          transitionDuration: 'normal',
        },
        '&[data-scrolled]': { shadow: 'md' },
      },
      false: {},
    },
    overlay: {
      true: {
        // `main` starts under the bar: the bar keeps its height but takes none from the flow.
        mb: '-14',
        // Pinned only once measured. Until then (the server HTML, or no script at all) the bar sits
        // in the same place in the flow but scrolls away with the hero, so a page opened at a hash
        // or part way down never shows the clear bar over the content under it.
        '&:not([data-measured])': { position: 'relative' },
        // The clear look, written once and selected two ways: `data-clear` once script has measured,
        // and before that (the server HTML) whenever `main` holds a hero end. The class that forces
        // Park's dark mode (`NIGHT_MODE`) is on the bar in both cases.
        '&:is([data-clear], :not([data-measured]):has(~ main [data-site-hero-end]))': {
          bg: 'transparent',
          borderColor: 'transparent',
          shadow: 'none',
          // Over the hero an outline button takes the night surface's light border.
          ...nightOutline,
        },
        // Text the host's nodes do not colour (a `currentColor` logo, say) follows the bar's mode.
        ...nightText,
      },
      false: {},
    },
  },
})

/**
 * Whether the bar is clear: the first hero end in `main` is below the bar's lower edge. `null` until
 * measured, which is the server HTML and the first client render; CSS styles the bar until then,
 * and does not pin it. Re-measured when `main`'s content adds or removes a hero end.
 */
function useClearBar(header: RefObject<HTMLElement | null>, active: boolean) {
  const [clear, setClear] = useState<boolean | null>(null)
  useEffect(() => {
    if (!active) return
    const node = header.current
    const main = node?.parentElement?.querySelector(':scope > main')
    if (!node || !main) {
      setClear(false)
      return
    }
    let marker: Element | null | undefined
    let observer: IntersectionObserver | undefined
    const look = () => {
      const next = main.querySelector(HERO_END)
      if (next === marker) return
      marker = next
      observer?.disconnect()
      observer = undefined
      if (!next) {
        setClear(false)
        return
      }
      // The callback fires once on `observe` with the current state, so a page opened at a hash
      // or reloaded mid-way starts solid.
      observer = new IntersectionObserver(
        (entries) => {
          const entry = entries.at(-1)
          if (!entry) return
          const edge = entry.rootBounds?.top ?? node.getBoundingClientRect().bottom
          setClear(entry.boundingClientRect.top >= edge)
        },
        { rootMargin: `-${node.offsetHeight}px 0px ${BELOW_THE_FOLD} 0px` },
      )
      observer.observe(next)
    }
    look()
    const mutations = new MutationObserver(look)
    mutations.observe(main, { childList: true, subtree: true })
    return () => {
      mutations.disconnect()
      observer?.disconnect()
    }
  }, [header, active])
  return clear
}

/** Whether the window has scrolled from the top. */
function useScrolled(active: boolean) {
  const [scrolled, setScrolled] = useState(false)
  useEffect(() => {
    if (!active) return
    const update = () => setScrolled(window.scrollY > 0)
    update()
    window.addEventListener('scroll', update, { passive: true })
    return () => window.removeEventListener('scroll', update)
  }, [active])
  return scrolled
}

/**
 * The top bar of `SiteLayout`: today's solid bar in `static`; pinned in `sticky`, and in `overlay`
 * once script has measured it, with a shadow once the page scrolls; in `overlay`, clear and forced
 * dark while a hero end in `main` is below it. `contained` centres its content in a row at
 * `SITE_MAX_W`.
 */
export function SiteHeader({
  mode,
  compact,
  contained,
  children,
}: {
  mode: SiteHeaderMode
  compact: boolean
  contained: boolean
  children: ReactNode
}) {
  const ref = useRef<HTMLElement>(null)
  const overlay = mode === 'overlay'
  const clear = useClearBar(ref, overlay)
  const scrolled = useScrolled(mode !== 'static')
  const state = {
    ref,
    'data-header': mode,
    'data-clear': overlay && clear ? '' : undefined,
    'data-measured': overlay && clear !== null ? '' : undefined,
    'data-scrolled': mode !== 'static' && scrolled ? '' : undefined,
    // Forced dark from the server HTML until script finds the hero end above the bar.
    className: cx(
      overlay && clear !== false && NIGHT_MODE,
      bar({ pinned: mode !== 'static', overlay }),
    ),
  }
  return contained ? (
    <styled.header
      {...state}
      h="14"
      bg="gray.surface.bg"
      borderBottomWidth="1px"
      borderColor="border"
    >
      <styled.div
        h="full"
        maxW={SITE_MAX_W}
        mx="auto"
        display="flex"
        alignItems="center"
        gap={compact ? { base: '3', md: '6' } : '6'}
        px={{ base: '4', md: '7' }}
      >
        {children}
      </styled.div>
    </styled.header>
  ) : (
    <styled.header
      {...state}
      h="14"
      bg="gray.surface.bg"
      borderBottomWidth="1px"
      borderColor="border"
      display="flex"
      alignItems="center"
      // Compact: below `md` the gaps tighten and below `sm` the section label goes, so the brand
      // and the actions fit a 375px screen.
      gap={compact ? { base: '3', md: '6' } : '6'}
      px={{ base: '4', md: '7' }}
    >
      {children}
    </styled.header>
  )
}
