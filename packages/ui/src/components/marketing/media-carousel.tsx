'use client'
import { ChevronLeftIcon, ChevronRightIcon } from 'lucide-react'
import { type MouseEvent, type ReactNode, useSyncExternalStore } from 'react'
import { css, cva } from '../../../styled-system/css'
import { styled } from '../../../styled-system/jsx'
import { MEDIA_LG, MEDIA_MD, useMediaQuery } from '../../layouts/app-shell/use-media-query'
import { ariaDisabledOutline } from '../../lib/aria-disabled'
import type { BlogCoverSpec } from '../../lib/blog-types'
import { BlogCover } from '../blog-cover/blog-cover'
import { Carousel, Heading, IconButton } from '../ui'
import { Eyebrow } from './eyebrow'
import { MarketingSection } from './marketing-section'

export interface MediaCarouselSlide {
  /** A gradient preset, or a photo that fills the tile in its place. */
  cover: BlogCoverSpec
  /** Shown over the cover's lower edge; a gradient slide's only text. */
  caption: string
}

export interface MediaCarouselProps {
  /** Goes on the section. */
  id?: string
  /** The carousel region's accessible name; not shown. */
  label: string
  eyebrow?: ReactNode
  title: ReactNode
  slides: MediaCarouselSlide[]
}

// Ark's own names are "Previous slide", "Next slide" and "Go to slide N"; these move a whole page,
// and a dot stands for a page.
const TRANSLATIONS = {
  prevTrigger: 'Previous slides',
  nextTrigger: 'Next slides',
  indicator: (index: number) => `Go to page ${index + 1}`,
}

const root = css({ gap: '0' })

// Ark lays the slides out as grid columns `var(--slide-item-size)` wide and sets that variable on
// its root from the page size it is told, which script only learns after mount. Set here on the
// item group, it wins over the inherited value, so the slide widths are CSS's at every width from
// the first paint: three across from `lg`, two from `md`, one below, with Ark's gap between.
const group = css({
  '--slide-item-size': {
    base: '100%',
    md: 'calc((100% - var(--slide-spacing)) / 2)',
    lg: 'calc((100% - 2 * var(--slide-spacing)) / 3)',
  },
  focusVisibleRing: 'outside',
})

// The dots' row is as tall as a dot and is there from the first paint wherever there will be dots,
// so filling it after mount moves nothing. Where one page holds every slide (two slides from `md`,
// three from `lg`) there are never dots, and it only hides. The current dot is also wider, so the
// page is not shown by colour alone.
const dotRow = cva({
  base: {
    justifyContent: 'center',
    alignItems: 'center',
    gap: '3',
    h: '2.5',
    mt: '4',
    '& [data-current]': { w: '5' },
  },
  variants: {
    onePageFrom: {
      md: { display: { base: 'flex', md: 'none' } },
      lg: { display: { base: 'flex', lg: 'none' } },
      never: { display: 'flex' },
    },
  },
})

/**
 * At its end an arrow is off through `aria-disabled`, not `disabled`, so a focused arrow keeps
 * focus when it reaches the end (Ark's own `disabled` is overridden). It looks off (the button
 * recipe's disabled style matches `aria-disabled`; the class drops the hover tint), and a press does
 * nothing: this handler runs before Ark's, which skips a prevented event.
 */
function arrow(off: boolean) {
  return {
    disabled: false,
    'aria-disabled': off || undefined,
    className: off ? ariaDisabledOutline : undefined,
    onClick: (event: MouseEvent) => {
      if (off) event.preventDefault()
    },
  }
}

const subscribeToNothing = () => () => {}

/** `false` on the server and while hydrating, `true` after, so both first renders agree. */
function useHydrated(): boolean {
  return useSyncExternalStore(
    subscribeToNothing,
    () => true,
    () => false,
  )
}

/**
 * Photos or gradient covers with captions, a page at a time: three from `lg`, two from `md`, one
 * below. Previous and next buttons sit at the end of the heading row; dots below, one per page,
 * when there is more than one page. No loop, no autoplay.
 */
export function MediaCarousel({ id, label, eyebrow, title, slides }: MediaCarouselProps) {
  const md = useMediaQuery(MEDIA_MD)
  const lg = useMediaQuery(MEDIA_LG)
  const hydrated = useHydrated()
  if (slides.length === 0) return null

  // The server cannot see the viewport, so it renders the desktop page (as does the first client
  // render, which must match it); the real size takes over once hydrated. At desktop width nothing
  // changes then.
  const perPage = !hydrated || lg ? 3 : md ? 2 : 1

  // Ark is told one slide a page and `perPage` a move, because it counts pages twice and the two
  // counts must agree:
  // - Before mount (the server HTML and the hydrating render) it seeds the count from its props: a
  //   page starts at every `slidesPerMove`-th slide and counts while start + `slidesPerPage` is at
  //   most the slide count. With `slidesPerPage` 1 every start below the count counts.
  // - After mount it measures: the scroll-snap positions of the slides it marks
  //   `scroll-snap-align: start` (every `slidesPerMove`-th), clamped to the item group's scroll
  //   range and deduplicated, so a last, partial page counts (it is the scroll's end).
  // Both are ceil(slides / perPage), so the server's dots and arrows are already final. With
  // `slidesPerPage` = `perPage` the seed would drop a partial last page (four slides at three a
  // page: one page, then two after mount). `slidesPerPage` does nothing else here: it only sets the
  // root's `--slides-per-page`, which the item group's widths (above) do not read.
  //
  // Off the current page Ark sets `aria-hidden="true"` on each slide its IntersectionObserver does
  // not report at least 60% in view (and on every slide before mount). That hides them from
  // assistive technology, not from Tab, but the slides hold nothing focusable (a cover and a
  // caption): the item group is their one tab stop (Ark gives it `tabindex="0"` when it holds
  // nothing tabbable), and while it has focus the arrow keys page.
  return (
    <MarketingSection id={id}>
      <Carousel.Root
        aria-label={label}
        className={root}
        slideCount={slides.length}
        slidesPerPage={1}
        slidesPerMove={perPage}
        translations={TRANSLATIONS}
      >
        <styled.div
          display="flex"
          alignItems="flex-end"
          justifyContent="space-between"
          gap="4"
          mb="5"
        >
          <styled.div minW="0" maxW="44rem">
            {eyebrow ? <Eyebrow>{eyebrow}</Eyebrow> : null}
            <Heading
              as="h2"
              textStyle={{ base: '2xl', md: '3xl' }}
              fontWeight="semibold"
              letterSpacing="tight"
              mt={eyebrow ? '1' : '0'}
            >
              {title}
            </Heading>
          </styled.div>
          <Carousel.Context>
            {(carousel) => (
              <styled.div display="flex" gap="2" flexShrink="0">
                <Carousel.PrevTrigger asChild {...arrow(!carousel.canScrollPrev)}>
                  <IconButton variant="outline" size="sm">
                    <ChevronLeftIcon />
                  </IconButton>
                </Carousel.PrevTrigger>
                <Carousel.NextTrigger asChild {...arrow(!carousel.canScrollNext)}>
                  <IconButton variant="outline" size="sm">
                    <ChevronRightIcon />
                  </IconButton>
                </Carousel.NextTrigger>
              </styled.div>
            )}
          </Carousel.Context>
        </styled.div>
        <Carousel.ItemGroup className={group}>
          {slides.map((slide, index) => (
            <Carousel.Item key={`${index}-${slide.caption}`} index={index}>
              <styled.figure position="relative" m="0" h="48" borderRadius="l2" overflow="hidden">
                <BlogCover cover={slide.cover} w="full" h="full" />
                {'src' in slide.cover ? (
                  // A photo can be light where the caption sits: a scrim keeps the white text legible.
                  <styled.span
                    aria-hidden="true"
                    position="absolute"
                    inset="0"
                    bgGradient="to-t"
                    gradientFrom="black.a8"
                    gradientTo="transparent"
                  />
                ) : null}
                <styled.figcaption
                  position="absolute"
                  insetX="4"
                  bottom="3"
                  color="white"
                  textStyle="sm"
                >
                  {slide.caption}
                </styled.figcaption>
              </styled.figure>
            </Carousel.Item>
          ))}
        </Carousel.ItemGroup>
        {slides.length > 1 ? (
          <Carousel.Context>
            {(carousel) => (
              // Park's IndicatorGroup renders its own dots, with no way to mark the current one for
              // assistive technology, so the group takes Ark's props (its arrow-key paging) here.
              <div
                {...carousel.getIndicatorGroupProps()}
                className={dotRow({
                  onePageFrom: slides.length <= 2 ? 'md' : slides.length <= 3 ? 'lg' : 'never',
                })}
              >
                {carousel.pageSnapPoints.length > 1
                  ? carousel.pageSnapPoints.map((_, index) => (
                      <Carousel.Indicator
                        key={index}
                        index={index}
                        aria-current={index === carousel.page ? 'true' : undefined}
                      />
                    ))
                  : null}
              </div>
            )}
          </Carousel.Context>
        ) : null}
      </Carousel.Root>
    </MarketingSection>
  )
}
