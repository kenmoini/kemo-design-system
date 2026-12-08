import type { SiteChrome } from '../../layouts/site-layout'
import type { ContactContent, ContactTopic } from './types'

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

export const testChrome: SiteChrome = {
  brand: 'Kemo',
  indexHref: '/home',
  navLabel: 'Site',
  nav: [{ label: 'Contact', href: '/contact', current: true }],
}

export const testContact: ContactContent = {
  heading: {
    eyebrow: 'Contact',
    title: 'Talk to the people who build Kemo',
    lede: 'A person on the team reads every message.',
  },
  topics: testTopics,
  channels: {
    title: 'Or reach us directly',
    items: [
      {
        label: 'Sales',
        description: 'Plans, pricing, procurement',
        action: { label: 'sales@kemo.example', href: 'mailto:sales@kemo.example' },
      },
      {
        label: 'Community',
        description: 'Ask other teams running Kemo',
        action: { label: 'Open the forum', href: '/community' },
      },
    ],
  },
  hubs: {
    title: 'Where we are',
    items: [
      { city: 'Lisbon', hours: '09:00 to 18:00 WET', days: 'Mon to Fri' },
      { city: 'Lagos', hours: '09:00 to 18:00 WAT', days: 'Mon to Fri' },
      { city: 'Osaka', hours: '09:00 to 18:00 JST', days: 'Mon to Fri' },
    ],
    note: 'Remote, with no office. Post: Kemo, Rua do Alecrim 26, 1200-018 Lisbon.',
  },
  shortcuts: [
    {
      icon: <span aria-hidden="true">*</span>,
      title: 'Ask the community',
      description: 'Other teams running Kemo answer most how-to questions within the hour.',
      action: { label: 'Open the forum', href: '/community' },
    },
    {
      title: 'Read the FAQ',
      description: 'Billing, access, deployments and limits, answered in one place.',
      action: { label: 'Browse the answers', href: 'https://kemo.example/faq' },
    },
    {
      title: 'Report a vulnerability',
      description: 'Mail the security team directly; a reply within four hours.',
      action: { label: 'security@kemo.example', href: 'mailto:security@kemo.example' },
    },
  ],
  formHeading: {
    title: 'Still need us? Write to the team',
    description: 'A person reads every message.',
  },
  faq: {
    title: 'Before you write',
    items: [
      { question: 'Do you offer a trial?', answer: 'Yes: every plan starts with 30 days free.' },
      { question: 'Can I talk to an engineer?', answer: 'Yes. Choose Sales.' },
    ],
  },
}
