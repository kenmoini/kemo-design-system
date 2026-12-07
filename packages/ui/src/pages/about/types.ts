import type { ReactNode } from 'react'
import type { BlogCoverSpec } from '../../lib/blog-types'
import type { SiteChrome } from '../../layouts/site-layout'
import type {
  FeatureGridItem,
  LogoCloudItem,
  MediaCarouselSlide,
  StatsBandItem,
  TeamPerson,
  TestimonialProps,
  TimelineItem,
} from '../../components/marketing'
import type { AboutLabels } from './content'

/** Everything the About page says. Each section after the hero is optional; absent, it is omitted. */
export interface AboutContent {
  hero: { eyebrow?: string; title: string; lede?: string }
  stats?: { label: string; items: StatsBandItem[] }
  logos?: { label: string; items: LogoCloudItem[] }
  story?: {
    eyebrow?: string
    title: string
    paragraphs: ReactNode[]
    cover: BlogCoverSpec
    caption?: string
  }
  values?: { eyebrow?: string; title: string; items: FeatureGridItem[] }
  life?: { eyebrow?: string; title: string; label: string; slides: MediaCarouselSlide[] }
  team?: { eyebrow?: string; title: string; description?: string; people: TeamPerson[] }
  testimonial?: TestimonialProps
  timeline?: { eyebrow?: string; title: string; items: TimelineItem[] }
  cta?: { title: string; description?: string }
}

export interface AboutPageProps {
  chrome: SiteChrome
  content: AboutContent
  /** Where "See open roles" goes; without it those buttons are not rendered. */
  careersHref?: string
  /** Where "Contact us" goes; without it that button is not rendered. */
  contactHref?: string
  /** The id of the story section, which the hero's "Read our story" button links to. */
  storyId?: string
  labels?: Partial<AboutLabels>
}
