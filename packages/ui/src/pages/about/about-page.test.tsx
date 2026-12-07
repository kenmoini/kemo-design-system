import { render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { AboutPage } from './about-page'
import { aboutLabels } from './content'
import { testChrome, testContent } from './test-content'
import type { AboutContent } from './types'

const hrefs = { careersHref: '/careers', contactHref: '/contact' }

function renderPage(content: AboutContent = testContent, extra: object = hrefs) {
  return render(<AboutPage chrome={testChrome} content={content} {...extra} />)
}

const h2s = () => screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent)

describe('AboutPage', () => {
  it('has one h1 and the six h2s in order', () => {
    renderPage()
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1)
    expect(h2s()).toEqual([
      'How it started',
      'What we care about',
      'Remote, with team weeks',
      'The people',
      'Where we have been',
      'Join us',
    ])
  })

  it('names the numbers list and overlays the header', () => {
    renderPage()
    expect(document.querySelector('dl')).toHaveAccessibleName('Kemo in numbers')
    expect(screen.getByRole('banner')).toHaveAttribute('data-header', 'overlay')
  })

  it('links the hero and the closing band', () => {
    renderPage()
    const roles = screen.getAllByRole('link', { name: 'See open roles' })
    expect(roles).toHaveLength(2)
    roles.forEach((link) => expect(link).toHaveAttribute('href', '/careers'))
    expect(screen.getByRole('link', { name: 'Read our story' })).toHaveAttribute('href', '#story')
    expect(screen.getByRole('link', { name: 'Contact us' })).toHaveAttribute('href', '/contact')
    expect(
      screen.getByRole('heading', { name: 'How it started' }).closest('section'),
    ).toHaveAttribute('id', 'story')
  })

  it('storyId moves the anchor and its target', () => {
    renderPage(testContent, { ...hrefs, storyId: 'our-story' })
    expect(screen.getByRole('link', { name: 'Read our story' })).toHaveAttribute(
      'href',
      '#our-story',
    )
  })

  it.each([
    ['stats', null],
    ['logos', 'Trusted by'],
    ['story', 'How it started'],
    ['values', 'What we care about'],
    ['life', 'Remote, with team weeks'],
    ['team', 'The people'],
    ['timeline', 'Where we have been'],
    ['cta', 'Join us'],
  ] as const)('omitting %s removes that section and nothing else', (key, heading) => {
    const { [key]: _omitted, ...rest } = testContent
    void _omitted
    const before = renderPage()
    const full = h2s()
    const fullLinks = screen.getAllByRole('link').length
    before.unmount()
    renderPage(rest as AboutContent)
    if (key === 'stats') expect(document.querySelector('dl')).toBeNull()
    if (key === 'logos') expect(screen.queryByText('Trusted by')).not.toBeInTheDocument()
    if (heading && key !== 'logos') expect(h2s()).toEqual(full.filter((t) => t !== heading))
    else expect(h2s()).toEqual(full)
    const lost = key === 'story' ? 1 : key === 'cta' ? 2 : 0
    expect(screen.getAllByRole('link')).toHaveLength(fullLinks - lost)
  })

  it('omits the testimonial when absent', () => {
    const { testimonial: _t, ...rest } = testContent
    void _t
    renderPage(rest)
    expect(screen.queryByText('They shipped what we needed.')).not.toBeInTheDocument()
  })

  it('omits a section with an empty list, heading included', () => {
    renderPage({
      ...testContent,
      values: { title: 'What we care about', items: [] },
      team: { title: 'The people', people: [] },
      timeline: { title: 'Where we have been', items: [] },
      life: { title: 'Remote, with team weeks', label: 'x', slides: [] },
    })
    expect(h2s()).toEqual(['How it started', 'Join us'])
  })

  it('without careersHref, both "See open roles" buttons go', () => {
    renderPage(testContent, { contactHref: '/contact' })
    expect(screen.queryByRole('link', { name: 'See open roles' })).not.toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Contact us' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Read our story' })).toBeInTheDocument()
  })

  it('without either href the closing band goes', () => {
    renderPage(testContent, {})
    expect(h2s()).not.toContain('Join us')
    expect(screen.queryByRole('link', { name: 'Contact us' })).not.toBeInTheDocument()
  })

  it('the hero has no story button without a story', () => {
    const { story: _s, ...rest } = testContent
    void _s
    renderPage(rest)
    expect(screen.queryByRole('link', { name: 'Read our story' })).not.toBeInTheDocument()
  })

  it('a label can be overridden alone', () => {
    render(
      <AboutPage
        chrome={testChrome}
        content={testContent}
        {...hrefs}
        labels={{ contact: 'Talk to us' }}
      />,
    )
    expect(screen.getByRole('link', { name: 'Talk to us' })).toBeInTheDocument()
    expect(screen.getAllByRole('link', { name: aboutLabels.openRoles })).toHaveLength(2)
  })

  it('shows the story caption over the cover', () => {
    renderPage()
    const story = screen.getByRole('heading', { name: 'How it started' }).closest('section')!
    expect(within(story).getByText('The first office')).toBeInTheDocument()
  })
})
