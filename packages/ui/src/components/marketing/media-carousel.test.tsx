import { act, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { hydrateRoot, type Root } from 'react-dom/client'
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
  return CAPTIONS.slice(0, count).map((caption, index) => ({
    cover: { preset: ((index % 6) + 1) as 1 | 2 | 3 | 4 | 5 | 6 },
    caption,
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

const dots = () => screen.queryAllByRole('button', { name: /^Go to slide/ })
const previous = () => screen.getByRole('button', { name: 'Previous slides' })
const next = () => screen.getByRole('button', { name: 'Next slides' })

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

  it('at lg, six slides are two pages: two dots, the first current, Previous disabled', async () => {
    viewport(3)
    render(<MediaCarousel {...heading} slides={slides(6)} />)
    await waitFor(() => expect(dots()).toHaveLength(2))
    expect(dots()[0]).toHaveAttribute('data-current')
    expect(previous()).toBeDisabled()
    expect(next()).toBeEnabled()
  })

  it('Next slides moves to page two and disables itself; a dot returns to page one', async () => {
    viewport(3)
    const user = userEvent.setup()
    render(<MediaCarousel {...heading} slides={slides(6)} />)
    await waitFor(() => expect(dots()).toHaveLength(2))
    await user.click(next())
    await waitFor(() => expect(dots()[1]).toHaveAttribute('data-current'))
    expect(dots()[0]).not.toHaveAttribute('data-current')
    expect(next()).toBeDisabled()
    expect(previous()).toBeEnabled()
    await user.click(screen.getByRole('button', { name: 'Go to slide 1' }))
    await waitFor(() => expect(dots()[0]).toHaveAttribute('data-current'))
    expect(previous()).toBeDisabled()
  })

  it('with the slides focused, the arrow keys move a page', async () => {
    viewport(3)
    const user = userEvent.setup()
    render(<MediaCarousel {...heading} slides={slides(6)} />)
    const group = document.querySelector<HTMLElement>('[data-part=item-group]')!
    await waitFor(() => expect(group).toHaveAttribute('tabindex', '0'))
    act(() => group.focus())
    await user.keyboard('{ArrowRight}')
    await waitFor(() => expect(dots()[1]).toHaveAttribute('data-current'))
    await user.keyboard('{ArrowLeft}')
    await waitFor(() => expect(dots()[0]).toHaveAttribute('data-current'))
  })

  it('at lg, three slides fill one page: no dots and both buttons disabled', async () => {
    viewport(3)
    render(<MediaCarousel {...heading} slides={slides(3)} />)
    await act(async () => {})
    expect(dots()).toHaveLength(0)
    expect(previous()).toBeDisabled()
    expect(next()).toBeDisabled()
  })

  it('one or two slides: no empty page, no dots, both buttons disabled, at every width', async () => {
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
      expect(previous()).toBeDisabled()
      expect(next()).toBeDisabled()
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

  it('renders the same server HTML at every width', () => {
    viewport(1)
    const phone = renderToString(<MediaCarousel {...heading} slides={slides(6)} />)
    viewport(3)
    expect(renderToString(<MediaCarousel {...heading} slides={slides(6)} />)).toBe(phone)
  })

  it('hydrates at lg without a warning, the server HTML already showing the final page', async () => {
    viewport(3)
    const ui = <MediaCarousel {...heading} slides={slides(6)} />
    const host = document.createElement('div')
    host.innerHTML = renderToString(ui)
    expect(within(host).getAllByRole('button', { name: /^Go to slide/ })).toHaveLength(2)
    expect(within(host).getByRole('button', { name: 'Previous slides' })).toBeDisabled()
    expect(within(host).getByRole('button', { name: 'Next slides' })).toBeEnabled()
    document.body.append(host)
    const recovered: unknown[] = []
    let root: Root | undefined
    await act(async () => {
      root = hydrateRoot(host, ui, { onRecoverableError: (error) => recovered.push(error) })
    })
    await act(async () => {})
    expect(recovered).toEqual([])
    expect(within(host).getAllByRole('button', { name: /^Go to slide/ })).toHaveLength(2)
    expect(within(host).getByRole('button', { name: 'Previous slides' })).toBeDisabled()
    expect(within(host).getByRole('button', { name: 'Next slides' })).toBeEnabled()
    act(() => root?.unmount())
    host.remove()
  })

  it('hydrates at md without a warning, then takes two slides a page', async () => {
    viewport(2)
    const ui = <MediaCarousel {...heading} slides={slides(6)} />
    const host = document.createElement('div')
    host.innerHTML = renderToString(ui)
    expect(within(host).getAllByRole('button', { name: /^Go to slide/ })).toHaveLength(2)
    document.body.append(host)
    const recovered: unknown[] = []
    let root: Root | undefined
    await act(async () => {
      root = hydrateRoot(host, ui, { onRecoverableError: (error) => recovered.push(error) })
    })
    await waitFor(() =>
      expect(within(host).getAllByRole('button', { name: /^Go to slide/ })).toHaveLength(3),
    )
    expect(recovered).toEqual([])
    act(() => root?.unmount())
    host.remove()
  })

  it('counts a last partial page from the server on: four slides at lg are two pages', async () => {
    viewport(3)
    const ui = <MediaCarousel {...heading} slides={slides(4)} />
    const host = document.createElement('div')
    host.innerHTML = renderToString(ui)
    expect(within(host).getAllByRole('button', { name: /^Go to slide/ })).toHaveLength(2)
    expect(within(host).getByRole('button', { name: 'Next slides' })).toBeEnabled()
    render(ui)
    await act(async () => {})
    expect(dots()).toHaveLength(2)
    expect(next()).toBeEnabled()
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
