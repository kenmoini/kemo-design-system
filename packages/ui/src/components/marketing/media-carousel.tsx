'use client'
import { ChevronLeftIcon, ChevronRightIcon } from 'lucide-react'
import { type ReactNode, useSyncExternalStore } from 'react'
import { css } from '../../../styled-system/css'
import { styled } from '../../../styled-system/jsx'
import { MEDIA_LG, MEDIA_MD, useMediaQuery } from '../../layouts/app-shell/use-media-query'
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

// Ark's own names are "Previous slide" and "Next slide"; these buttons move a whole page.
const TRANSLATIONS = { prevTrigger: 'Previous slides', nextTrigger: 'Next slides' }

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

// The current dot is also wider, so the page is not shown by colour alone.
const dots = css({ justifyContent: 'center', mt: '4', '& [data-current]': { w: '5' } })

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

  return (
    <MarketingSection id={id}>
      {/* Ark counts pages twice: before mount from `slideCount`, `slidesPerMove` and
          `slidesPerPage` (a page counts only if it is full), and after mount from the slides'
          scroll-snap positions (a last, partial page counts). With one slide a page and `perPage`
          a move, both counts are ceil(slides / perPage), so the server's dots and disabled buttons
          are final; the snap points (every `perPage`-th slide) are the same either way. The
          widths come from CSS (above), not from `slidesPerPage`. */}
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
          <styled.div display="flex" gap="2" flexShrink="0">
            <Carousel.PrevTrigger asChild>
              <IconButton variant="outline" size="sm">
                <ChevronLeftIcon />
              </IconButton>
            </Carousel.PrevTrigger>
            <Carousel.NextTrigger asChild>
              <IconButton variant="outline" size="sm">
                <ChevronRightIcon />
              </IconButton>
            </Carousel.NextTrigger>
          </styled.div>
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
        <Carousel.Context>
          {(carousel) =>
            carousel.pageSnapPoints.length > 1 ? <Carousel.IndicatorGroup className={dots} /> : null
          }
        </Carousel.Context>
      </Carousel.Root>
    </MarketingSection>
  )
}
