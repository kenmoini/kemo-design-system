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

  it('leaves the section spacing between the last section and the footer', () => {
    renderPage()
    const body = screen.getByRole('main').firstElementChild!
    expect(body.className).toContain('pb_12')
    expect(body.className).toContain('md:pb_16')
    expect(within(body as HTMLElement).getByRole('heading', { name: 'Join us' })).toBeVisible()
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
      stats: { label: 'Kemo in numbers', items: [] },
      logos: { label: 'Trusted by', items: [] },
    })
    expect(document.querySelector('dl')).toBeNull()
    expect(screen.queryByText('Trusted by')).not.toBeInTheDocument()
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

  it('omits a story without paragraphs: section, id and hero button', () => {
    const full = renderPage()
    const fullH2s = h2s()
    const fullLinks = screen.getAllByRole('link').length
    full.unmount()
    renderPage({ ...testContent, story: { ...testContent.story!, paragraphs: [] } })
    expect(h2s()).toEqual(fullH2s.filter((t) => t !== 'How it started'))
    expect(document.getElementById('story')).toBeNull()
    expect(screen.queryByRole('link', { name: 'Read our story' })).not.toBeInTheDocument()
    expect(screen.getAllByRole('link')).toHaveLength(fullLinks - 1)
  })

  const heroOf = () => screen.getByRole('heading', { level: 1 }).closest('[class*="pb_"]')!

  it('the hero has deep padding exactly when the stats band renders', () => {
    const full = renderPage()
    expect(document.querySelector('dl')).not.toBeNull()
    expect(heroOf().className).toContain('pb_24')
    expect(heroOf().className).toContain('md:pb_32')
    full.unmount()
    const withoutStats: AboutContent = { ...testContent }
    delete withoutStats.stats
    for (const content of [
      { ...testContent, stats: { label: 'Kemo in numbers', items: [] } },
      withoutStats,
    ]) {
      const view = renderPage(content)
      expect(document.querySelector('dl')).toBeNull()
      expect(heroOf().className).not.toContain('pb_24')
      expect(heroOf().className).toContain('pb_12')
      expect(heroOf().className).toContain('md:pb_16')
      view.unmount()
    }
  })

  it('the overlay header wins over a chrome that sets its own', () => {
    const chrome = { ...testChrome, header: 'static' } as typeof testChrome
    render(<AboutPage chrome={chrome} content={testContent} {...hrefs} />)
    expect(screen.getByRole('banner')).toHaveAttribute('data-header', 'overlay')
  })

  it('with only contactHref the hero has no roles button and the band only Contact us', () => {
    renderPage(testContent, { contactHref: '/contact' })
    const band = screen.getByRole('heading', { name: 'Join us' }).closest('section')!
    expect(
      within(band)
        .getAllByRole('link')
        .map((l) => l.textContent),
    ).toEqual(['Contact us'])
    expect(screen.queryByRole('link', { name: 'See open roles' })).not.toBeInTheDocument()
  })

  it('orders the buttons: hero roles then story; band contact then roles', () => {
    renderPage()
    const hero = screen.getByRole('heading', { level: 1 }).closest('[class*="pb_"]') as HTMLElement
    expect(
      within(hero)
        .getAllByRole('link')
        .map((l) => l.textContent),
    ).toEqual(['See open roles', 'Read our story'])
    const band = screen.getByRole('heading', { name: 'Join us' }).closest('section')!
    expect(
      within(band)
        .getAllByRole('link')
        .map((l) => l.textContent),
    ).toEqual(['Contact us', 'See open roles'])
  })

  it('the hero buttons are large and the closing band ones the default size', () => {
    renderPage()
    const hero = heroOf() as HTMLElement
    within(hero)
      .getAllByRole('link')
      .forEach((l) => expect(l).toHaveClass('button--size_lg'))
    const band = screen.getByRole('heading', { name: 'Join us' }).closest('section')!
    within(band)
      .getAllByRole('link')
      .forEach((l) => {
        expect(l).toHaveClass('button--size_md')
        expect(l).not.toHaveClass('button--size_lg')
      })
  })

  it('trims the team to the first six below lg and the first four below md', () => {
    renderPage()
    const team = screen.getByRole('heading', { name: 'The people' }).closest('section')!
    const classes = team.querySelector('ul')!.className
    expect(classes).toContain('[&_>_li:nth-child(n_+_5)]:mdDown:d_none')
    expect(classes).toContain('[&_>_li:nth-child(n_+_7)]:lgDown:d_none')
  })

  it('the story figure is captioned by its own figcaption; a photo cover uses its alt', () => {
    const view = renderPage()
    // A browser names a figure from its figcaption (jsdom does not compute it): the caption is the
    // figure's own, and no `aria-labelledby` repeats it.
    const caption = screen.getByText('The first office')
    expect(caption.tagName).toBe('FIGCAPTION')
    const figure = caption.parentElement!
    expect(figure.tagName).toBe('FIGURE')
    expect(figure.closest('section')).toHaveAttribute('id', 'story')
    expect(figure).not.toHaveAttribute('aria-labelledby')
    view.unmount()
    renderPage({
      ...testContent,
      story: {
        ...testContent.story!,
        cover: { src: '/office.jpg', alt: 'The office kitchen' },
      },
    })
    expect(screen.getByRole('img', { name: 'The office kitchen' })).toHaveAttribute(
      'src',
      '/office.jpg',
    )
  })
})
