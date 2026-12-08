import { formatCount } from '../../lib/format-count'
import type { ContactVariant } from './types'

/**
 * The contact form's words. Where a value is inserted the label is a function. The validation
 * messages belong to `contactSchema` and are not here.
 */
export const contactLabels = {
  /** The form's accessible name on the page; Self-service first uses `formHeading`'s title instead when there is one. */
  form: 'Contact form',
  /** The topic's label as radio cards. */
  topicCards: 'What is it about?',
  /** The topic's label as a select. */
  topicSelect: 'Topic',
  name: 'Name',
  email: 'Work email',
  emailPlaceholder: 'you@company.com',
  company: 'Company (optional)',
  message: 'Message',
  messagePlaceholder: 'What should we know?',
  send: 'Send message',
  /** The Send button's label while the host's `onSubmit` is pending. */
  sending: 'Sending',
  /** The alert when `onSubmit` rejects without a message of its own. */
  failed: 'We could not send your message. Try again.',
  sentTitle: 'Message sent',
  thanks: (firstName: string) => `Thanks, ${firstName}.`,
  writeTo: (email: string) => `We will write to ${email}.`,
  summaryTopic: 'Topic',
  summaryMessage: 'Message',
  sendAnother: 'Send another message',
  /** Under the message once it nears the limit: "1,843 of 2,000". */
  count: (length: number, max: number) => `${formatCount(length)} of ${formatCount(max)}`,
}

export type ContactLabels = typeof contactLabels

export const contactVariants: Record<ContactVariant, { title: string; description: string }> = {
  'side-by-side': {
    title: 'Side by side',
    description:
      'The form in a card beside the direct channels and the hubs; on a phone the form comes first.',
  },
  'self-service': {
    title: 'Self-service first',
    description: 'Shortcut cards first, then the form beside a FAQ, and the hubs as a strip below.',
  },
}
