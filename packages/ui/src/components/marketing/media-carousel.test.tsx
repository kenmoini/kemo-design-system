import { act, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { hydrateRoot, type Root } from 'react-dom/client'
import type { ReactElement } from 'react'
import { renderToString } from 'react-dom/server'
import { afterEach, describe, expect, it, type MockInstance, vi } from 'vitest'
import { MEDIA_LG, MEDIA_MD } from '../../layouts/app-shell/use-media-query'
import { setMediaMatches } from '../../test/media'
import { MediaCarousel, type MediaCarouselSlide } from './media-carousel'

const CAPTIONS = [
  'Team week, Porto',
  'On-call handover',
  'Demo day',
  'Release day',
  'Support rota',
  'Team week, Lisbon',
]

function slides(count: number): MediaCarouselSlide[] {
  return Array.from({ length: count }, (_, index) => ({
    cover: { preset: ((index % 6) + 1) as 1 | 2 | 3 | 4 | 5 | 6 },
    caption: CAPTIONS[index] ?? `Slide ${index + 1}`,
  }))
}

const heading = {
  label: 'Life at Kemo photos',
  eyebrow: 'Life at Kemo',
  title: 'Remote, with two team weeks a year',
}

const SLIDE = 300
const GAP = 16 // Park's default `spacing`, which the item group's gap uses

let spies: MockInstance[] = []
function restoreLayout() {
  spies.reverse().forEach((spy) => spy.mockRestore())
  spies = []
}
afterEach(restoreLayout)

/**
 * jsdom has no layout, and after mount Ark counts pages from it: the scroll-snap positions of the
 * slides (their rects and `scroll-snap-align`) clamped to the item group's scroll range. This sets
 * the viewport's media queries and lays the slides out as the component's CSS does there, `perPage`
 * across. It also reads `scroll-snap-align` live, as a browser's computed style does (jsdom's is a
 * snapshot, and Zag caches it per element).
 */
function viewport(perPage: 1 | 2 | 3) {
  restoreLayout()
  setMediaMatches(MEDIA_MD, perPage >= 2)
  setMediaMatches(MEDIA_LG, perPage === 3)
  const width = perPage * SLIDE + (perPage - 1) * GAP
  const part = (el: Element) => (el as HTMLElement).dataset.part
  const box = (left: number, w: number) =>
    ({ x: left, y: 0, left, top: 0, right: left + w, bottom: 0, width: w, height: 0 }) as DOMRect
  const computed = window.getComputedStyle.bind(window)
  spies.push(
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (
      this: Element,
    ) {
      if (part(this) === 'item') {
        return box(Number((this as HTMLElement).dataset.index) * (SLIDE + GAP), SLIDE)
      }
      return box(0, part(this) === 'item-group' ? width : 0)
    }),
    vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockImplementation(function (
      this: HTMLElement,
    ) {
      return part(this) === 'item-group' ? width : 0
    }),
    vi.spyOn(Element.prototype, 'scrollWidth', 'get').mockImplementation(function (this: Element) {
      const count = this.querySelectorAll('[data-part=item]').length
      return part(this) === 'item-group' ? count * SLIDE + (count - 1) * GAP : 0
    }),
    vi.spyOn(window, 'getComputedStyle').mockImplementation((el, pseudo) => {
      const style = computed(el, pseudo)
      if (part(el) !== 'item') return style
      return new Proxy(style, {
        get(target, key) {
          if (key === 'getPropertyValue') {
            return (name: string) => (el as HTMLElement).style.getPropertyValue(name)
          }
          const value = Reflect.get(target, key, target) as unknown
          return typeof value === 'function' ? value.bind(target) : value
        },
      })
    }),
  )
}

const DOT = /^Go to page/
const dots = (host: HTMLElement = document.body) =>
  within(host).queryAllByRole('button', { name: DOT })
const previous = (host: HTMLElement = document.body) =>
  within(host).getByRole('button', { name: 'Previous slides' })
const next = (host: HTMLElement = document.body) =>
  within(host).getByRole('button', { name: 'Next slides' })

/** An arrow at an end is off through `aria-disabled` and stays focusable (no native `disabled`). */
function expectOff(button: HTMLElement) {
  expect(button).toHaveAttribute('aria-disabled', 'true')
  expect(button).toBeEnabled()
}

function expectOn(button: HTMLElement) {
  expect(button).not.toHaveAttribute('aria-disabled')
  expect(button).toBeEnabled()
}

/** The current page, 1-based, as the dots say it: `aria-current="true"` on that dot alone. */
function expectPage(page: number, host: HTMLElement = document.body) {
  const found = dots(host)
  expect(found.map((dot) => dot.getAttribute('aria-current'))).toEqual(
    found.map((_, index) => (index === page - 1 ? 'true' : null)),
  )
}

// Hydrated roots are not Testing Library's, so its cleanup does not unmount them.
let hydrated: { root?: Root; host: HTMLElement }[] = []
afterEach(() => {
  for (const { root, host } of hydrated) {
    act(() => root?.unmount())
    host.remove()
  }
  hydrated = []
})

/** Renders `ui` to HTML (kept as `server`), then hydrates it in the document (`host`). */
async function serverThenHydrate(ui: ReactElement) {
  const host = document.createElement('div')
  host.innerHTML = renderToString(ui)
  const server = host.cloneNode(true) as HTMLElement
  document.body.append(host)
  const entry: (typeof hydrated)[number] = { host }
  hydrated.push(entry)
  const recovered: unknown[] = []
  await act(async () => {
    entry.root = hydrateRoot(host, ui, { onRecoverableError: (error) => recovered.push(error) })
  })
  await act(async () => {})
  return { server, host, recovered }
}

describe('MediaCarousel', () => {
  it('is a region named by label, holding the heading row with the two buttons at its end', () => {
    viewport(3)
    render(<MediaCarousel {...heading} slides={slides(6)} />)
    const region = screen.getByRole('region', { name: 'Life at Kemo photos' })
    expect(region).toHaveAttribute('aria-roledescription', 'carousel')
    expect(screen.getByText('Life at Kemo')).toBeInTheDocument()
    const title = within(region).getByRole('heading', {
      level: 2,
      name: 'Remote, with two team weeks a year',
    })
    const order = [title, previous(), next()]
    for (const node of order) expect(region).toContainElement(node)
    expect(
      title.compareDocumentPosition(previous()) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy()
    expect(
      previous().compareDocumentPosition(next()) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy()
  })

  it('at lg, six slides are two pages: dots named by page, the first current, Previous off', async () => {
    viewport(3)
    render(<MediaCarousel {...heading} slides={slides(6)} />)
    await waitFor(() => expect(dots()).toHaveLength(2))
    expect(dots().map((dot) => dot.getAttribute('aria-label'))).toEqual([
      'Go to page 1',
      'Go to page 2',
    ])
    expectPage(1)
    expectOff(previous())
    expectOn(next())
  })

  it('Next slides moves to page two and turns itself off; a dot returns to page one', async () => {
    viewport(3)
    const user = userEvent.setup()
    render(<MediaCarousel {...heading} slides={slides(6)} />)
    await waitFor(() => expect(dots()).toHaveLength(2))
    await user.click(next())
    await waitFor(() => expectPage(2))
    expectOff(next())
    expectOn(previous())
    await user.click(screen.getByRole('button', { name: 'Go to page 1' }))
    await waitFor(() => expectPage(1))
    expectOff(previous())
  })

  it('focus stays on Next slides when it reaches the last page', async () => {
    viewport(3)
    const user = userEvent.setup()
    render(<MediaCarousel {...heading} slides={slides(6)} />)
    await waitFor(() => expect(dots()).toHaveLength(2))
    act(() => next().focus())
    await user.keyboard('{Enter}')
    await waitFor(() => expectPage(2))
    expectOff(next())
    expect(next()).toHaveFocus()
  })

  it('an arrow that is off does nothing when clicked or pressed with Enter or Space', async () => {
    viewport(3)
    const user = userEvent.setup()
    render(<MediaCarousel {...heading} slides={slides(6)} />)
    await waitFor(() => expect(dots()).toHaveLength(2))
    expectOff(previous())
    await user.click(previous())
    act(() => previous().focus())
    await user.keyboard('{Enter}')
    await user.keyboard(' ')
    await act(async () => {})
    expectPage(1)
    expectOff(previous())
    await user.click(next())
    await waitFor(() => expectPage(2))
    await user.click(next())
    act(() => next().focus())
    await user.keyboard('{Enter}')
    await user.keyboard(' ')
    await act(async () => {})
    expectPage(2)
    expectOff(next())
  })

  it('with the slides focused, the arrow keys move a page', async () => {
    viewport(3)
    const user = userEvent.setup()
    render(<MediaCarousel {...heading} slides={slides(6)} />)
    const group = document.querySelector<HTMLElement>('[data-part=item-group]')!
    await waitFor(() => expect(group).toHaveAttribute('tabindex', '0'))
    act(() => group.focus())
    await user.keyboard('{ArrowRight}')
    await waitFor(() => expectPage(2))
    await user.keyboard('{ArrowLeft}')
    await waitFor(() => expectPage(1))
  })

  it('with a dot focused, the arrow keys move a page', async () => {
    // The dots' group takes Ark's group props on a plain `div` (its key handling), not Park's part.
    viewport(3)
    const user = userEvent.setup()
    render(<MediaCarousel {...heading} slides={slides(6)} />)
    await waitFor(() => expect(dots()).toHaveLength(2))
    act(() => screen.getByRole('button', { name: 'Go to page 1' }).focus())
    await user.keyboard('{ArrowRight}')
    await waitFor(() => expectPage(2))
    await user.keyboard('{ArrowLeft}')
    await waitFor(() => expectPage(1))
  })

  it('at lg, three slides fill one page: no dots and both arrows off', async () => {
    viewport(3)
    render(<MediaCarousel {...heading} slides={slides(3)} />)
    await act(async () => {})
    expect(dots()).toHaveLength(0)
    expectOff(previous())
    expectOff(next())
  })

  it('one or two slides: no empty page, no dots, both arrows off, at every width', async () => {
    const cases = [
      [3, 1],
      [3, 2],
      [2, 1],
      [2, 2],
      [1, 1],
    ] as const
    for (const [perPage, count] of cases) {
      viewport(perPage)
      const { unmount } = render(<MediaCarousel {...heading} slides={slides(count)} />)
      await act(async () => {})
      expect(dots()).toHaveLength(0)
      expectOff(previous())
      expectOff(next())
      expect(document.querySelectorAll('[data-part=item]')).toHaveLength(count)
      unmount()
    }
  })

  it('shows three slides a page from lg, two from md and one below', async () => {
    const pages = { 3: 2, 2: 3, 1: 6 } as const
    for (const perPage of [3, 2, 1] as const) {
      viewport(perPage)
      const { unmount } = render(<MediaCarousel {...heading} slides={slides(6)} />)
      await waitFor(() => expect(dots()).toHaveLength(pages[perPage]))
      unmount()
    }
  })

  it('lays the slides out with CSS per breakpoint, so the first paint needs no script', () => {
    viewport(1)
    render(<MediaCarousel {...heading} slides={slides(6)} />)
    const group = document.querySelector('[data-part=item-group]')!
    const widths = group.className.split(/\s+/).filter((name) => name.includes('--slide-item-size'))
    expect(widths.sort()).toEqual([
      '--slide-item-size_100%',
      'lg:--slide-item-size_calc((100%_-_2_*_var(--slide-spacing))_/_3)',
      'md:--slide-item-size_calc((100%_-_var(--slide-spacing))_/_2)',
    ])
  })

  it('reserves the dot row from the first paint, hidden only where one page holds every slide', () => {
    // One a page below `md`, two from `md`, three from `lg`: the row is needed below `md` from two
    // slides, from `md` from three, from `lg` from four.
    const hidden = { 1: null, 2: ['md:d_none'], 3: ['lg:d_none'], 4: [], 7: [] } as const
    for (const [count, expected] of Object.entries(hidden)) {
      viewport(3)
      const { unmount } = render(<MediaCarousel {...heading} slides={slides(Number(count))} />)
      const row = document.querySelector('[data-part=indicator-group]')
      if (expected === null) {
        expect(row).toBeNull()
      } else {
        const classes = row!.className.split(/\s+/)
        expect(classes).toEqual(expect.arrayContaining(['d_flex', 'h_2.5']))
        expect(classes.filter((name) => name.includes('d_none'))).toEqual(expected)
      }
      unmount()
    }
  })

  it('renders the same server HTML at every width', () => {
    viewport(1)
    const phone = renderToString(<MediaCarousel {...heading} slides={slides(6)} />)
    viewport(3)
    expect(renderToString(<MediaCarousel {...heading} slides={slides(6)} />)).toBe(phone)
  })

  it('hydrates at lg without a warning, the server HTML already showing the final page', async () => {
    viewport(3)
    const page = await serverThenHydrate(<MediaCarousel {...heading} slides={slides(6)} />)
    for (const host of [page.server, page.host]) {
      expect(dots(host)).toHaveLength(2)
      expectPage(1, host)
      expectOff(previous(host))
      expectOn(next(host))
    }
    expect(page.recovered).toEqual([])
  })

  it('hydrates at md without a warning, then takes two slides a page', async () => {
    viewport(2)
    const page = await serverThenHydrate(<MediaCarousel {...heading} slides={slides(6)} />)
    expect(dots(page.server)).toHaveLength(2)
    await waitFor(() => expect(dots(page.host)).toHaveLength(3))
    expect(page.recovered).toEqual([])
  })

  it('at phone width, two slides: the server sends the row empty, and the dots fill it', async () => {
    viewport(1)
    const page = await serverThenHydrate(<MediaCarousel {...heading} slides={slides(2)} />)
    expect(page.server.querySelector('[data-part=indicator-group]')).not.toBeNull()
    expect(dots(page.server)).toHaveLength(0)
    await waitFor(() => expect(dots(page.host)).toHaveLength(2))
    expect(page.recovered).toEqual([])
  })

  it('counts a last partial page from the server on: four slides at lg are two pages', async () => {
    viewport(3)
    const page = await serverThenHydrate(<MediaCarousel {...heading} slides={slides(4)} />)
    for (const host of [page.server, page.host]) {
      expect(dots(host)).toHaveLength(2)
      expectOn(next(host))
    }
  })

  it('a slide is a figure captioned by its caption; an image slide also keeps its alt', () => {
    viewport(3)
    render(
      <MediaCarousel
        {...heading}
        slides={[
          { cover: { preset: 4 }, caption: 'Team week, Porto' },
          { cover: { src: '/demo-day.png', alt: 'Ana demoing on stage' }, caption: 'Demo day' },
        ]}
      />,
    )
    // Ark keeps a slide out of the accessibility tree until its IntersectionObserver reports it in
    // view, which jsdom never does: hence `hidden: true`. A browser names a figure from its
    // figcaption; jsdom's name computation does not, so the caption is checked as the figcaption.
    const [gradient, photo] = screen.getAllByRole('figure', { hidden: true })
    expect(within(gradient!).getByText('Team week, Porto').tagName).toBe('FIGCAPTION')
    expect(gradient!.querySelector('[data-preset="4"]')).toHaveAttribute('aria-hidden', 'true')
    expect(within(gradient!).queryByRole('img', { hidden: true })).toBeNull()
    expect(within(photo!).getByText('Demo day').tagName).toBe('FIGCAPTION')
    expect(
      within(photo!).getByRole('img', { name: 'Ana demoing on stage', hidden: true }),
    ).toHaveAttribute('src', '/demo-day.png')
  })

  it('renders nothing for an empty list', () => {
    viewport(3)
    const { container } = render(<MediaCarousel {...heading} slides={[]} />)
    expect(container).toBeEmptyDOMElement()
  })

  it('puts id on the section', () => {
    viewport(3)
    const { container } = render(<MediaCarousel {...heading} id="life" slides={slides(2)} />)
    expect(container.querySelector('section')).toHaveAttribute('id', 'life')
  })
})
