import type { ContactContent, ContactVariant } from '@kenmoini/ui'
import { CircleHelpIcon, KeyRoundIcon, MessagesSquareIcon } from 'lucide-react'
import { css } from '../../styled-system/css'

// The Contact page's copy, word for word from the approved playback's desktop frames
// (docs/superpowers/specs/assets/2026-12-07-contact-playback.html), with the lines the playback only
// describes (the reply sentences, the two notes and the FAQ answers) from the spec's "Copy" table.
// Nothing here talks to a server: a name or message containing "fail" is rejected, as on the blog.

// The address in the Security note: underlined like the page's own links, so it is not told apart
// by colour alone inside the muted note.
const noteLink = css({
  color: 'fg.default',
  textDecoration: 'underline',
  textUnderlineOffset: '2px',
  borderRadius: 'l1',
  focusVisibleRing: 'outside',
})

/** The two layouts' headings; the rest of the copy is shared. */
export const contactHeadings: Record<ContactVariant, ContactContent['heading']> = {
  'side-by-side': {
    eyebrow: 'Contact',
    title: 'Talk to the people who build Kemo',
    lede: 'Sales, support or something else: a person on the team reads every message, usually within one working day.',
  },
  'self-service': {
    eyebrow: 'Contact',
    title: 'The quickest way to an answer',
    lede: 'Most questions have a faster route than a form. Start here.',
  },
}

/** Everything the page says, with the side-by-side heading; each layout draws the keys it uses. */
export const contactContent: ContactContent = {
  heading: contactHeadings['side-by-side'],
  topics: [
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
          <a href="mailto:security@kemo.example" className={noteLink}>
            security@kemo.example
          </a>{' '}
          and we will send an encryption key.
        </>
      ),
    },
    {
      id: 'other',
      label: 'Something else',
      description: 'Press, partnerships',
      reply: 'We reply within three working days.',
    },
  ],
  channels: {
    title: 'Or reach us directly',
    items: [
      {
        label: 'Sales',
        description: 'Plans, pricing, procurement',
        action: { label: 'sales@kemo.example', href: 'mailto:sales@kemo.example' },
      },
      {
        label: 'Support',
        description: 'For customers, around the clock',
        action: { label: 'support@kemo.example', href: 'mailto:support@kemo.example' },
      },
      {
        label: 'Security',
        description: 'Report a vulnerability',
        action: { label: 'security@kemo.example', href: 'mailto:security@kemo.example' },
      },
      {
        label: 'Community',
        description: 'Ask other teams running Kemo',
        action: { label: 'Open the forum', href: '/forum' },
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
      icon: <MessagesSquareIcon />,
      title: 'Ask the community',
      description: 'Other teams running Kemo answer most how-to questions within the hour.',
      action: { label: 'Open the forum', href: '/forum' },
    },
    {
      icon: <CircleHelpIcon />,
      title: 'Read the FAQ',
      description: 'Billing, access, deployments and limits, answered in one place.',
      action: { label: 'Browse the answers', href: '/faq' },
    },
    {
      icon: <KeyRoundIcon />,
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
      {
        question: 'Do you offer a trial?',
        answer: 'Yes: every plan starts with 30 days free, no card needed.',
      },
      {
        question: 'Can I talk to an engineer?',
        answer:
          'Yes. Choose Sales and say what you run today; a platform engineer joins the first call.',
      },
      {
        question: 'Where is my data stored?',
        answer:
          'In the region you choose when you create a workspace: Frankfurt, Virginia or Singapore. It does not leave that region.',
      },
      {
        question: 'How do I change my plan?',
        answer:
          "An owner can change it at any time in the console's settings. Upgrades apply at once; downgrades at the end of the billing period.",
      },
      {
        question: 'Do you sign a DPA?',
        answer:
          'Yes. Our data processing agreement is ready to sign; ask for it under Something else.',
      },
    ],
  },
}

/** The page's content for one layout: the shared copy under that layout's heading. */
export function contactContentFor(variant: ContactVariant): ContactContent {
  return { ...contactContent, heading: contactHeadings[variant] }
}

export const contactDelayMs = 600

/**
 * Resolves after `contactDelayMs`; rejects, after the same wait, when the name or the message
 * contains "fail" in any case. Takes the form's values (only the two it reads are typed).
 */
export async function mockContactSubmit(values: { name: string; message: string }): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve, contactDelayMs))
  if ([values.name, values.message].some((value) => /fail/i.test(value))) {
    throw new Error(
      'We could not send your message. Nothing was lost: try again, or write to sales@kemo.example.',
    )
  }
}
