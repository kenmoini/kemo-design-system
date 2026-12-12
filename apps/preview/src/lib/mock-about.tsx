import type { AboutContent } from '@kenmoini/ui'
import { CircleDotIcon, ContrastIcon, FlagIcon, PencilLineIcon } from 'lucide-react'
import { css } from '../../styled-system/css'

// The About page's copy, word for word from the approved playback
// (docs/superpowers/specs/assets/2026-12-06-about-playback.html). The team reuses the blog mock's
// authors; the playback gives Priya Raman the role she has at the company, not her blog byline.

const avatar = css({
  display: 'grid',
  placeItems: 'center',
  flexShrink: 0,
  w: '10',
  h: '10',
  borderRadius: 'full',
  bgGradient: 'cover4',
  color: 'white',
  textStyle: 'sm',
  fontWeight: 'semibold',
})

export const aboutContent: AboutContent = {
  hero: {
    eyebrow: 'About Kemo',
    title: 'We build the console we wanted to be on call with.',
    lede: 'A small, remote team making deployment and operations calm for people who run their own services.',
  },
  stats: {
    label: 'Kemo in numbers',
    items: [
      { value: '2019', label: 'Founded' },
      { value: '38', label: 'People' },
      { value: '11', label: 'Countries' },
      { value: '4,200', label: 'Teams on Kemo' },
    ],
  },
  logos: {
    label: 'Trusted by platform teams at',
    items: [
      { name: 'Northwind' },
      { name: 'Halcyon' },
      { name: 'LUMEN' },
      { name: 'Fjord&Co' },
      { name: 'Quanta' },
      { name: 'Tessel' },
    ],
  },
  story: {
    eyebrow: 'Our story',
    title: 'Built by people who carry the pager',
    paragraphs: [
      'We started Kemo after one too many nights spent reading a dashboard that told us everything except what had changed. Four of us had run platforms at larger companies, and each of us had built the same internal console twice.',
      'So we built it a third time, in the open, for everyone else. Today Kemo runs deployments for more than four thousand teams, and we still take our own pager.',
    ],
    cover: { preset: 2 },
    caption: 'The first office, Lisbon, 2019',
  },
  values: {
    eyebrow: 'Values',
    title: 'What we hold to',
    items: [
      {
        icon: <ContrastIcon />,
        title: 'Calm over clever',
        description: 'Boring tools that behave the same way every time.',
      },
      {
        icon: <PencilLineIcon />,
        title: 'Show the work',
        description: 'Every change says who made it and why.',
      },
      {
        icon: <CircleDotIcon />,
        title: 'Default to open',
        description: 'Roadmap, incidents and pricing are public.',
      },
      {
        icon: <FlagIcon />,
        title: 'Own the outcome',
        description: 'Whoever ships it carries the pager.',
      },
    ],
  },
  life: {
    eyebrow: 'Life at Kemo',
    title: 'Remote, with two team weeks a year',
    label: 'Life at Kemo',
    slides: [
      { cover: { preset: 4 }, caption: 'Team week, Porto' },
      { cover: { preset: 3 }, caption: 'On-call handover' },
      { cover: { preset: 1 }, caption: 'Demo day' },
      { cover: { preset: 6 }, caption: 'Release day' },
      { cover: { preset: 2 }, caption: 'Support rota' },
      { cover: { preset: 5 }, caption: 'Team week, Lisbon' },
    ],
  },
  team: {
    eyebrow: 'The team',
    title: '38 people in 11 countries',
    description: 'A few of the people you will meet.',
    people: [
      { name: 'Priya Raman', role: 'Co-founder, CEO', location: 'Lisbon', cover: 1 },
      { name: 'Luis Ferreira', role: 'Co-founder, CTO', location: 'Porto', cover: 3 },
      { name: 'Dan Okafor', role: 'Product engineer', location: 'Lagos', cover: 4 },
      { name: 'Mei Tanaka', role: 'Site reliability engineer', location: 'Osaka', cover: 6 },
      { name: 'Ana Souza', role: 'Product designer', location: 'São Paulo', cover: 5 },
      { name: 'Noor Haddad', role: 'Support lead', location: 'Amman', cover: 2 },
      { name: 'Ifeoma Chukwu', role: 'Developer advocate', location: 'Abuja', cover: 6 },
      { name: 'Sven Olsen', role: 'Infrastructure engineer', location: 'Bergen', cover: 3 },
    ],
  },
  testimonial: {
    quote:
      '“We moved forty services to Kemo in a quarter. The part I remember is that nobody was paged.”',
    name: 'Amara Osei',
    role: 'Head of Platform, Northwind',
    // A gradient tile like the team's; the name beside it says who it is.
    avatar: (
      <span aria-hidden="true" className={avatar}>
        AO
      </span>
    ),
  },
  timeline: {
    eyebrow: 'Timeline',
    title: 'How we got here',
    items: [
      { label: '2019', text: 'Founded in Lisbon by four platform engineers.' },
      { label: '2020', text: 'First public beta; 60 teams in a month.' },
      { label: '2022', text: 'Console 1.0 and the first paying customer.' },
      { label: '2024', text: 'Multi-cluster and the schema browser.' },
      { label: '2026', text: '4,200 teams, 38 people, still no office.' },
    ],
  },
  cta: { title: 'Come build it with us', description: 'Eight open roles, all remote.' },
}
