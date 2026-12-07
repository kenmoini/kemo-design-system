import type { SiteChrome } from '../../layouts/site-layout'
import { UserAvatar } from '../../components/user-avatar'
import type { AboutContent } from './types'

export const testChrome: SiteChrome = {
  brand: 'Kemo',
  indexHref: '/home',
  navLabel: 'Site',
  nav: [{ label: 'About', href: '/about', current: true }],
}

export const testContent: AboutContent = {
  hero: {
    eyebrow: 'About Kemo',
    title: 'We build the console you wish you had',
    lede: 'A small team.',
  },
  stats: {
    label: 'Kemo in numbers',
    items: [
      { value: '12k', label: 'Clusters' },
      { value: '40', label: 'Countries' },
      { value: '99.99%', label: 'Uptime' },
      { value: '120', label: 'People' },
    ],
  },
  logos: {
    label: 'Trusted by',
    items: [{ name: 'Acme' }, { name: 'Globex' }, { name: 'Initech' }],
  },
  story: {
    eyebrow: 'Our story',
    title: 'How it started',
    paragraphs: ['It began in a kitchen.', 'Then it grew.'],
    cover: { preset: 2 },
    caption: 'The first office',
  },
  values: {
    eyebrow: 'Values',
    title: 'What we care about',
    items: [
      { title: 'Be plain', description: 'Say it simply.' },
      { title: 'Be kind', description: 'Assume good faith.' },
    ],
  },
  life: {
    eyebrow: 'Life',
    title: 'Remote, with team weeks',
    label: 'Life at Kemo photos',
    slides: [
      { cover: { preset: 1 }, caption: 'Team week, Porto' },
      { cover: { preset: 3 }, caption: 'Demo day' },
    ],
  },
  team: {
    eyebrow: 'Team',
    title: 'The people',
    description: 'Spread over nine time zones.',
    people: [
      { name: 'Priya Raman', role: 'Engineering' },
      { name: 'Jonas Lindqvist', role: 'Design' },
    ],
  },
  testimonial: {
    quote: 'They shipped what we needed.',
    name: 'Ada Okafor',
    role: 'CTO, Acme',
    avatar: <UserAvatar user={{ name: 'Ada Okafor' }} size="md" />,
  },
  timeline: {
    eyebrow: 'History',
    title: 'Where we have been',
    items: [
      { label: '2019', text: 'Founded.' },
      { label: '2023', text: 'Ten thousand clusters.' },
    ],
  },
  cta: { title: 'Join us', description: 'We are hiring.' },
}
