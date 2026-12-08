import type { ReactNode } from 'react'
import type { FaqItem } from '../../components/marketing'
import type { SiteChrome } from '../../layouts/site-layout'
import type { ContactLabels } from './content'
import type { ContactValues } from './schemas'

/** One thing a visitor can write about. Choosing it changes the reply sentence and the note. */
export interface ContactTopic {
  /** The value sent as `topic`. */
  id: string
  label: string
  /** A short line under the label on its radio card (the select shows the label only). */
  description?: string
  /** A whole sentence, with its full stop, beside the Send button and in the confirmation. */
  reply: string
  /** Shown under the topic control while this topic is chosen. */
  note?: ReactNode
}

export interface ContactFormProps {
  /**
   * The topics to choose from; with none there is no topic control and `topic` is sent as `''`.
   * One is always chosen: if the list changes and no longer holds the chosen topic, the first is
   * chosen. (`defaultTopic` is read on mount only, so it does not pick again.)
   */
  topics: ContactTopic[]
  /** `cards`: a radio card group. `select`: a select. */
  topicControl: 'cards' | 'select'
  /**
   * The topic chosen at first, when it names one of `topics`; otherwise the first. Read on mount
   * only: changing it later does not move the choice.
   */
  defaultTopic?: string
  /**
   * Receives the trimmed values. Resolve to show the confirmation; reject to keep everything typed
   * and show the error's message (or `labels.failed` when it has none).
   */
  onSubmit: (values: ContactValues) => void | Promise<void>
  labels?: Partial<ContactLabels>
  /** Names the form, which makes it a `form` landmark. `ContactPage` passes this or `aria-labelledby`. */
  'aria-label'?: string
  /** The id of the element that names the form, such as the heading over it. */
  'aria-labelledby'?: string
}

/** The two layouts of the page: the form beside the ways to reach us, or the shortcuts first. */
export type ContactVariant = 'side-by-side' | 'self-service'

/** A link the page draws: `mailto:`, `tel:` and absolute URLs as plain anchors, paths through the chrome's link component. */
export interface ContactAction {
  label: string
  href: string
}

/** Everything the Contact page says. Each section after the heading is optional; absent, it is omitted. */
export interface ContactContent {
  heading: { eyebrow?: string; title: string; lede?: string }
  topics: ContactTopic[]
  /** Side by side only: ways to reach the team directly. */
  channels?: {
    title: string
    items: { label: string; description?: string; action: ContactAction }[]
  }
  /** Both layouts: where the team is, with an optional line under the list. */
  hubs?: {
    title: string
    items: { city: string; hours: string; days?: string }[]
    note?: string
  }
  /** Self-service only: cards with a link, above the form. */
  shortcuts?: {
    icon?: ReactNode
    title: string
    description: string
    action: ContactAction
  }[]
  /** Self-service only: the heading over the form. */
  formHeading?: { title: string; description?: string }
  /** Self-service only: questions beside the form. */
  faq?: { title: string; items: FaqItem[] }
}

export interface ContactPageProps {
  variant: ContactVariant
  chrome: SiteChrome
  content: ContactContent
  /** Receives the form's trimmed values; resolve to confirm, reject to show the error's message. */
  onSubmit: ContactFormProps['onSubmit']
  /** The topic chosen at first, when it names one of `content.topics`. */
  defaultTopic?: string
  labels?: Partial<ContactLabels>
}
