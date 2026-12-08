import type { ContactTopic } from './types'

/** The demo's four topics: two with a note, one of them a node with a link. */
export const testTopics: ContactTopic[] = [
  {
    id: 'sales',
    label: 'Sales',
    description: 'Plans, pricing, a demo',
    reply: 'Sales replies within one working day.',
  },
  {
    id: 'support',
    label: 'Support',
    description: 'Something is not working',
    reply: 'Support replies within four working hours.',
    note: 'Already a customer? The Help menu in the console reaches the engineer on call faster than this form.',
  },
  {
    id: 'security',
    label: 'Security',
    description: 'Report a vulnerability',
    reply: 'Security replies within four hours.',
    note: (
      <>
        Please do not put the details of a vulnerability in this form. Write to{' '}
        <a href="mailto:security@kemo.example">security@kemo.example</a> and we will send an
        encryption key.
      </>
    ),
  },
  {
    id: 'other',
    label: 'Something else',
    description: 'Press, partnerships',
    reply: 'We reply within three working days.',
  },
]
