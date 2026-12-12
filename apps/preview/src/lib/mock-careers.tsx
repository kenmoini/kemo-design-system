import type {
  CareersContent,
  CareersJob,
  CareersJobPageProps,
  CareersLocation,
  CareersTeam,
  ProseBlock,
} from '@kenmoini/ui'
import { CalendarDaysIcon, EuroIcon, PencilLineIcon } from 'lucide-react'

// The Careers pages' copy, word for word from the approved playback
// (docs/superpowers/specs/assets/2026-12-08-careers-playback.html): the openings page, the eight
// roles' titles, lines and pay bands, and the Senior Platform Engineer's text; the head count is
// About's (38), not the playback's 34, so the two pages agree. The other seven roles' first three
// sections are written in the same voice; "How we hire" and "What you get" are the same in every
// role. Nothing here talks to a server: a name containing "fail" is rejected, as on Contact, and the
// CV never leaves the browser.

/** The openings page's words; the roles are `careersJobs`. */
export const careersContent: CareersContent = {
  hero: {
    eyebrow: 'Careers',
    title: 'Help teams ship without holding their breath',
    lede: 'We are thirty-eight people in eleven countries building calm deployment tools. We work in writing, in daylight hours, and we publish every pay band.',
  },
  stats: {
    label: 'Kemo in numbers',
    items: [
      { value: '38', label: 'People' },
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
        icon: <PencilLineIcon />,
        title: 'Writing first',
        description: 'Decisions live in documents, not in meetings you had to be awake for.',
      },
      {
        icon: <CalendarDaysIcon />,
        title: 'Four-day week',
        description: 'Thirty-two hours, Monday to Thursday, at full pay.',
      },
      {
        icon: <EuroIcon />,
        title: 'Open pay bands',
        description: 'Every role lists its band. Same band wherever you live.',
      },
    ],
  },
  roles: { title: 'Open roles' },
  closing: {
    title: "Don't see your role?",
    description: 'Tell us what you would do here. We read every note.',
    // `/contact` drops the query when it redirects, so the layout is named.
    action: { label: 'Write to us', href: '/contact/side-by-side?topic=other' },
  },
}

/** The teams, in the order the openings page draws their groups. */
export const careersTeams: CareersTeam[] = [
  { id: 'engineering', label: 'Engineering' },
  { id: 'design', label: 'Design' },
  { id: 'community', label: 'Community' },
  { id: 'customers', label: 'Customers' },
  { id: 'product', label: 'Product' },
  { id: 'operations', label: 'Operations' },
]

/** The places a role can be open to; a role open anywhere lists all three. */
export const careersLocations: CareersLocation[] = [
  { id: 'europe', label: 'Europe' },
  { id: 'africa', label: 'Africa' },
  { id: 'asia-pacific', label: 'Asia-Pacific' },
]

const anywhere = careersLocations.map((location) => location.id)

/** The last two sections, the same in every role. */
const sharedSections: ProseBlock[] = [
  { type: 'heading', level: 2, text: 'How we hire' },
  {
    type: 'list',
    ordered: true,
    items: [
      'A 30-minute call with the hiring manager.',
      'A paid exercise: four hours, €300.',
      'Two conversations with the team.',
      'An offer within a week.',
    ],
  },
  { type: 'heading', level: 2, text: 'What you get' },
  {
    type: 'paragraph',
    content:
      'A four-day week at full pay, the same band wherever you live, and a yearly budget for your desk and your learning.',
  },
]

/** A role's text: its own first three sections, then the shared two. */
function roleText(role: string, work: string[], lookFor: string[]): ProseBlock[] {
  return [
    { type: 'heading', level: 2, text: 'The role' },
    { type: 'paragraph', content: role },
    { type: 'heading', level: 2, text: 'What you will do' },
    { type: 'list', items: work },
    { type: 'heading', level: 2, text: 'What we look for' },
    { type: 'list', items: lookFor },
    ...sharedSections,
  ]
}

/** The open roles, in the order each team's group lists them. */
export const careersJobs: CareersJob[] = [
  {
    slug: 'senior-platform-engineer',
    title: 'Senior Platform Engineer',
    team: 'engineering',
    location: 'Remote, Europe',
    locations: ['europe'],
    type: 'Full-time',
    pay: '€95k to €120k',
    posted: '2 December 2026',
    body: roleText(
      'You will own the control plane that schedules a hundred thousand rollouts a day, and make it boring: predictable, observable, and easy to change.',
      [
        'Design and run the scheduler and its queues.',
        'Cut the time from merge to first healthy pod.',
        'Write the decisions down so the next person can disagree well.',
      ],
      [
        'You have run a scheduler or a queue in production.',
        'You write clearly and enjoy being edited.',
        'You would rather delete code than add a flag.',
      ],
    ),
  },
  {
    slug: 'staff-engineer-deploy-pipeline',
    title: 'Staff Engineer, Deploy Pipeline',
    team: 'engineering',
    location: 'Remote, anywhere',
    locations: anywhere,
    type: 'Full-time',
    pay: '€120k to €150k',
    posted: '28 November 2026',
    body: roleText(
      'You will lead the pipeline that takes a merged change to a running service, and make every step of it explain itself: what ran, why it waited, and what happens next.',
      [
        'Set the direction for the build, release and rollback stages.',
        'Turn the slowest step of a deploy into the one nobody notices.',
        'Review designs across teams and leave each one simpler.',
      ],
      [
        'You have owned a delivery system other engineers relied on.',
        'You can explain a trade-off in a paragraph, not a meeting.',
        'You measure before you optimise.',
      ],
    ),
  },
  {
    slug: 'site-reliability-engineer',
    title: 'Site Reliability Engineer',
    team: 'engineering',
    location: 'Remote, Asia-Pacific',
    locations: ['asia-pacific'],
    type: 'Full-time',
    pay: '€90k to €115k',
    posted: '25 November 2026',
    body: roleText(
      'You will keep our own clusters healthy through the Asia-Pacific day, and turn every page you take into a fix that stops the next one.',
      [
        'Share the on-call rota with five others, one week in six.',
        'Write the runbooks you wish you had been given.',
        'Remove the alerts that wake people for nothing.',
      ],
      [
        'You have carried a pager for a production Kubernetes estate.',
        'You stay calm and write things down during an incident.',
        'You prefer a small, certain fix to a large, clever one.',
      ],
    ),
  },
  {
    slug: 'product-designer',
    title: 'Product Designer',
    team: 'design',
    location: 'Remote, Europe or Africa',
    locations: ['europe', 'africa'],
    type: 'Full-time',
    pay: '€80k to €100k',
    posted: '1 December 2026',
    body: roleText(
      'You will design the screens operators read at three in the morning, so the next step is obvious without a manual.',
      [
        'Shape new features from the first sketch to the shipped screen.',
        'Test your designs with the teams who run Kemo every day.',
        'Keep the design system and the product telling the same story.',
      ],
      [
        'You have designed tools for technical people.',
        'You can show the decisions behind your work, not only the pictures.',
        'You are glad to hear that a screen is confusing.',
      ],
    ),
  },
  {
    slug: 'developer-advocate',
    title: 'Developer Advocate',
    team: 'community',
    location: 'Remote, anywhere',
    locations: anywhere,
    type: 'Full-time',
    pay: '€75k to €95k',
    posted: '20 November 2026',
    body: roleText(
      'You will be the person the community writes to first, and bring what they tell you back to the people who build Kemo.',
      [
        'Answer questions in the forum and turn the common ones into guides.',
        'Write and record walkthroughs of real deployments.',
        'Bring the three loudest requests to planning each month.',
      ],
      [
        'You have run services yourself and can show your working.',
        'You write and speak plainly.',
        'You would rather help a stranger than stand on a stage.',
      ],
    ),
  },
  {
    slug: 'support-engineer',
    title: 'Support Engineer',
    team: 'customers',
    location: 'Remote, Africa',
    locations: ['africa'],
    type: 'Full-time',
    pay: '€60k to €78k',
    posted: '27 November 2026',
    body: roleText(
      'You will answer the questions customers cannot answer themselves, and make sure nobody has to ask the same one twice.',
      [
        'Work each ticket from the first reply to the fix, with an engineer beside you.',
        'Reproduce problems on a cluster of your own.',
        'Write the answers up so the next customer finds them first.',
      ],
      [
        'You have supported a technical product, or run one.',
        'You can read a log and a manifest without flinching.',
        'You stay kind when someone is having a bad day.',
      ],
    ),
  },
  {
    slug: 'technical-writer',
    title: 'Technical Writer',
    team: 'product',
    location: 'Remote, anywhere',
    locations: anywhere,
    type: 'Contract',
    pay: '€400 a day',
    posted: '18 November 2026',
    body: roleText(
      'You will write the documentation that takes a team from sign-up to a first deploy in an afternoon, without opening a ticket.',
      [
        'Rewrite the getting-started guide and its examples.',
        'Document each release with its engineers before it ships.',
        'Delete the pages nobody reads.',
      ],
      [
        'You have documented a product for developers.',
        'You run every command before you write it down.',
        'You enjoy being edited, and editing others.',
      ],
    ),
  },
  {
    slug: 'people-operations-lead',
    title: 'People Operations Lead',
    team: 'operations',
    location: 'Remote, Europe',
    locations: ['europe'],
    type: 'Part-time',
    pay: '€48k to €60k',
    posted: '24 November 2026',
    body: roleText(
      'You will look after how thirty-eight people in eleven countries are hired, paid and supported, and keep every process written down and fair.',
      [
        'Run hiring from the first call to the signed offer.',
        'Keep pay, contracts and leave right in every country we hire in.',
        'Write the handbook so a new starter needs nobody to explain it.',
      ],
      [
        'You have run people operations for a remote team.',
        'You are careful with numbers and with people’s privacy.',
        'You can say no clearly and kindly.',
      ],
    ),
  },
]

/** The apply card's heading and line, the confirmation's reply sentence and the privacy line. */
export const careersApply: CareersJobPageProps['apply'] = {
  title: 'Apply for this role',
  description: 'We reply to every application within five working days.',
  reply: 'We reply to every application within five working days.',
  privacy: 'We use what you send only to consider you for this role.',
}

/** The "Questions?" line at the foot of a role's summary card. */
export const careersContact: NonNullable<CareersJobPageProps['contact']> = {
  label: 'careers@kemo.example',
  href: 'mailto:careers@kemo.example',
}

export const careersDelayMs = 600

/**
 * Resolves after `careersDelayMs`; rejects, after the same wait, when the name contains "fail" in
 * any case. Takes the apply form's values (only the one it reads is typed): the CV is never read.
 */
export async function mockApplySubmit(values: { name: string }): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve, careersDelayMs))
  if (/fail/i.test(values.name)) {
    throw new Error(
      'We could not send your application. Nothing was lost: try again, or write to careers@kemo.example.',
    )
  }
}
