import type { SiteChrome } from '../../layouts/site-layout'
import type {
  CareersContent,
  CareersJob,
  CareersJobPageProps,
  CareersLocation,
  CareersTeam,
} from './types'

export const testChrome: SiteChrome = {
  brand: 'Kemo',
  indexHref: '/home',
  navLabel: 'Site',
  nav: [{ label: 'Careers', href: '/careers', current: true }],
}

export const testContent: CareersContent = {
  hero: {
    eyebrow: 'Careers',
    title: 'Help teams ship without holding their breath',
    lede: 'We are thirty-four people in eleven countries building calm deployment tools.',
  },
  stats: {
    label: 'Kemo in numbers',
    items: [
      { value: '34', label: 'People' },
      { value: '11', label: 'Countries' },
      { value: '100%', label: 'Remote since 2019' },
      { value: '4 days', label: 'Working week' },
    ],
  },
  values: {
    title: 'How we work',
    description: 'What you can count on, whatever the role.',
    items: [
      {
        title: 'Writing first',
        description: 'Decisions live in documents, not in meetings you had to be awake for.',
      },
      { title: 'Four-day week', description: 'Thirty-two hours, Monday to Thursday, at full pay.' },
      {
        title: 'Open pay bands',
        description: 'Every role lists its band. Same band wherever you live.',
      },
    ],
  },
  roles: { title: 'Open roles' },
  closing: {
    title: "Don't see your role?",
    description: 'Tell us what you would do here. We read every note.',
    action: { label: 'Write to us', href: '/contact/side-by-side?topic=other' },
  },
}

/** Four teams, in the order the groups are drawn; Operations has one role. */
export const testTeams: CareersTeam[] = [
  { id: 'engineering', label: 'Engineering' },
  { id: 'design', label: 'Design' },
  { id: 'product', label: 'Product' },
  { id: 'operations', label: 'Operations' },
]

export const testLocations: CareersLocation[] = [
  { id: 'europe', label: 'Europe' },
  { id: 'africa', label: 'Africa' },
  { id: 'asia-pacific', label: 'Asia-Pacific' },
]

const anywhere = testLocations.map((l) => l.id)

const body = (title: string): CareersJob['body'] => [
  { type: 'heading', level: 2, text: 'The role' },
  { type: 'paragraph', content: `What the ${title} does, in a paragraph.` },
]

/**
 * Eight roles shaped like the playback's: two open anywhere (every location id), one without a pay
 * band. "engineering" matches no title, only the Engineering team's label.
 */
export const testJobs: CareersJob[] = [
  {
    slug: 'senior-platform-engineer',
    title: 'Senior Platform Engineer',
    team: 'engineering',
    location: 'Remote, Europe',
    locations: ['europe'],
    type: 'Full-time',
    pay: '€95k to €120k',
    posted: '2 December 2026',
    body: body('Senior Platform Engineer'),
  },
  {
    slug: 'staff-engineer-deploy-pipeline',
    title: 'Staff Engineer, Deploy Pipeline',
    team: 'engineering',
    location: 'Remote, anywhere',
    locations: anywhere,
    type: 'Full-time',
    pay: '€120k to €150k',
    body: body('Staff Engineer'),
  },
  {
    slug: 'site-reliability-engineer',
    title: 'Site Reliability Engineer',
    team: 'engineering',
    location: 'Remote, Asia-Pacific',
    locations: ['asia-pacific'],
    type: 'Full-time',
    pay: '€90k to €115k',
    body: body('Site Reliability Engineer'),
  },
  {
    slug: 'product-designer',
    title: 'Product Designer',
    team: 'design',
    location: 'Remote, Europe or Africa',
    locations: ['europe', 'africa'],
    type: 'Full-time',
    pay: '€80k to €100k',
    body: body('Product Designer'),
  },
  {
    slug: 'brand-designer',
    title: 'Brand Designer',
    team: 'design',
    location: 'Remote, Africa',
    locations: ['africa'],
    type: 'Contract',
    body: body('Brand Designer'),
  },
  {
    slug: 'technical-writer',
    title: 'Technical Writer',
    team: 'product',
    location: 'Remote, anywhere',
    locations: anywhere,
    type: 'Contract',
    pay: '€400 a day',
    body: body('Technical Writer'),
  },
  {
    slug: 'product-manager',
    title: 'Product Manager',
    team: 'product',
    location: 'Remote, Europe',
    locations: ['europe'],
    type: 'Full-time',
    pay: '€90k to €110k',
    body: body('Product Manager'),
  },
  {
    slug: 'people-operations-lead',
    title: 'People Operations Lead',
    team: 'operations',
    location: 'Remote, Europe',
    locations: ['europe'],
    type: 'Part-time',
    pay: '€48k to €60k',
    body: body('People Operations Lead'),
  },
]

/**
 * The apply card's words. The line under the heading differs from the reply sentence here, so a
 * test can tell the form's line from the confirmation's sentence.
 */
export const testApply: CareersJobPageProps['apply'] = {
  title: 'Apply for this role',
  description: 'It takes about five minutes. A CV is all we need.',
  reply: 'We reply to every application within five working days.',
  privacy: 'We use what you send only to consider you for this role.',
}

/** The job page's "Questions?" address: a `mailto:`, so a plain anchor. */
export const testContact: NonNullable<CareersJobPageProps['contact']> = {
  label: 'careers@kemo.example',
  href: 'mailto:careers@kemo.example',
}
