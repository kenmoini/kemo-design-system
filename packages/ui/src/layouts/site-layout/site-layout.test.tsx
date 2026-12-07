import { act, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { renderToString } from 'react-dom/server'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { LinkComponent } from '../../lib/link-component'
import { matchMediaStub, setMediaMatches } from '../../test/media'
import { MEDIA_MD } from '../app-shell/use-media-query'
import { SiteHeroEnd, SiteLayout } from './site-layout'

const base = { brand: 'Kemo', indexHref: '/home', navLabel: 'Site' }

describe('SiteLayout', () => {
  it('puts the skip link first, inside the banner, and targets the one main', () => {
    render(
      <SiteLayout {...base}>
        <p>Body</p>
      </SiteLayout>,
    )
    const first = screen.getAllByRole('link')[0]
    expect(first).toHaveTextContent('Skip to content')
    expect(first).toHaveAttribute('href', '#main')
    expect(within(screen.getByRole('banner')).getByText('Skip to content')).toBe(first)
    const mains = screen.getAllByRole('main')
    expect(mains).toHaveLength(1)
    expect(mains[0]).toHaveAttribute('id', 'main')
    expect(mains[0]).toHaveAttribute('tabindex', '-1')
  })

  it('links the brand to indexHref with the section label', () => {
    const { rerender } = render(
      <SiteLayout {...base} section="Blog">
        x
      </SiteLayout>,
    )
    const brand = screen.getByRole('link', { name: /Kemo/ })
    expect(brand).toHaveAttribute('href', '/home')
    expect(brand).toHaveTextContent('/ Blog')
    rerender(<SiteLayout {...base}>x</SiteLayout>)
    expect(screen.getByRole('link', { name: /Kemo/ })).not.toHaveTextContent('/')
  })

  it('names the navigation and marks the current item', () => {
    const { rerender } = render(
      <SiteLayout
        {...base}
        nav={[
          { label: 'Posts', href: '/blog', current: true },
          { label: 'About', href: '/about' },
        ]}
      >
        x
      </SiteLayout>,
    )
    expect(screen.getByRole('navigation', { name: 'Site' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Posts' })).toHaveAttribute('aria-current', 'page')
    expect(screen.getByRole('link', { name: 'About' })).not.toHaveAttribute('aria-current')
    rerender(
      <SiteLayout {...base} nav={[]}>
        x
      </SiteLayout>,
    )
    expect(screen.queryByRole('navigation')).not.toBeInTheDocument()
  })

  it('keys nav items by position, so two may share an href', () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {})
    render(
      <SiteLayout
        {...base}
        nav={[
          { label: 'Posts', href: '/blog' },
          { label: 'Latest', href: '/blog' },
        ]}
      >
        x
      </SiteLayout>,
    )
    expect(screen.getByRole('link', { name: 'Posts' })).toHaveAttribute('href', '/blog')
    expect(screen.getByRole('link', { name: 'Latest' })).toHaveAttribute('href', '/blog')
    expect(error).not.toHaveBeenCalled()
    error.mockRestore()
  })

  it('compact hides the section label below sm and tightens the header gap', () => {
    const { rerender } = render(
      <SiteLayout {...base} section="Forum">
        x
      </SiteLayout>,
    )
    expect(screen.getByText('/ Forum')).not.toHaveClass('d_none')
    expect(screen.getByRole('banner')).toHaveClass('gap_6')
    expect(screen.getByRole('banner')).not.toHaveClass('gap_3')
    rerender(
      <SiteLayout {...base} section="Forum" compact>
        x
      </SiteLayout>,
    )
    expect(screen.getByText('/ Forum')).toHaveClass('d_none', 'sm:d_inline')
    expect(screen.getByRole('banner')).toHaveClass('gap_3', 'md:gap_6')
  })

  it('rings the brand and nav links with the library focus ring', () => {
    render(
      <SiteLayout {...base} nav={[{ label: 'Posts', href: '/blog' }]}>
        x
      </SiteLayout>,
    )
    const banner = screen.getByRole('banner')
    for (const name of [/Kemo/, 'Posts']) {
      const link = within(banner).getByRole('link', { name })
      expect(link).toHaveClass('focus-v-ring_outside')
      // `colorPalette.default` names a variable nothing declares.
      expect(link.className).not.toContain('colorPalette.default')
    }
  })

  it('renders search and actions in the top bar', () => {
    render(
      <SiteLayout {...base} search={<input aria-label="Find" />} actions={<button>Act</button>}>
        x
      </SiteLayout>,
    )
    const banner = screen.getByRole('banner')
    expect(within(banner).getByLabelText('Find')).toBeInTheDocument()
    expect(within(banner).getByRole('button', { name: 'Act' })).toBeInTheDocument()
  })

  it('prints the year and the footer node', () => {
    render(
      <SiteLayout {...base} year={2026} footer={<span>Fine print</span>}>
        x
      </SiteLayout>,
    )
    const footer = screen.getByRole('contentinfo')
    expect(footer).toHaveTextContent('© 2026 Kemo')
    expect(footer).toHaveTextContent('Fine print')
  })

  it('keeps the one-row footer exactly as it was without footerNav', () => {
    const html = (props: object) => {
      const { unmount } = render(
        <SiteLayout {...base} year={2026} footer={<span>Fine print</span>} {...props}>
          x
        </SiteLayout>,
      )
      const out = screen.getByRole('contentinfo').outerHTML
      unmount()
      return out
    }
    const plain = html({})
    expect(plain).toMatchInlineSnapshot(
      `"<footer class="bd-t-w_1px bd-c_border px_4 md:px_7 py_4 d_flex jc_space-between gap_4 textStyle_xs c_fg.subtle"><div class=""><span>Fine print</span></div><div class="">© 2026 Kemo</div></footer>"`,
    )
    expect(html({ footerNav: [] })).toBe(plain)
    expect(html({ footerNav: [{ title: 'Empty', links: [] }], tagline: 'T' })).toBe(plain)
  })

  describe('columned footer', () => {
    const footerNav = [
      {
        title: 'Product',
        links: [
          { label: 'Console', href: '/console' },
          { label: 'Docs', href: '/docs' },
        ],
      },
      { title: 'Empty', links: [] },
      { title: 'Company', links: [{ label: 'About', href: '/about', current: true }] },
    ]
    const columned = (props: object = {}) =>
      render(
        <SiteLayout
          {...base}
          year={2026}
          logo={<i data-testid="logo" />}
          footerNav={footerNav}
          tagline="Calm deployments."
          legal={[
            { label: 'Privacy', href: '/privacy' },
            { label: 'Terms', href: '/terms' },
          ]}
          footer={<span>Fine print</span>}
          {...props}
        >
          x
        </SiteLayout>,
      )

    it('names the landmark, titles the lists and skips the empty group', () => {
      columned()
      const nav = screen.getByRole('navigation', { name: 'Footer' })
      const lists = within(nav).getAllByRole('list')
      expect(lists.map((l) => l.getAttribute('aria-labelledby'))).toHaveLength(2)
      expect(screen.getByRole('list', { name: 'Product' })).toBeInTheDocument()
      expect(screen.getByRole('list', { name: 'Company' })).toBeInTheDocument()
      expect(screen.queryByText('Empty')).not.toBeInTheDocument()
      expect(
        within(screen.getByRole('list', { name: 'Product' }))
          .getAllByRole('link')
          .map((a) => a.textContent),
      ).toEqual(['Console', 'Docs'])
      expect(screen.getByRole('link', { name: 'About' })).toHaveAttribute('aria-current', 'page')
      // The titles are not headings: the outline is the page's.
      expect(within(screen.getByRole('contentinfo')).queryAllByRole('heading')).toHaveLength(0)
    })

    it('puts the brand over the tagline, and the base row after the groups', () => {
      columned()
      const footer = screen.getByRole('contentinfo')
      const brand = within(footer).getByRole('link', { name: 'Kemo' })
      expect(brand).toHaveAttribute('href', '/home')
      expect(within(brand).getByTestId('logo')).toBeInTheDocument()
      expect(footer).toHaveTextContent('Calm deployments.')
      expect(footer).toHaveTextContent('© 2026 Kemo')
      expect(footer).toHaveTextContent('Fine print')
      const legal = within(footer).getByRole('list', { name: 'Legal' })
      expect(
        within(legal)
          .getAllByRole('link')
          .map((a) => a.textContent),
      ).toEqual(['Privacy', 'Terms'])
      const nav = screen.getByRole('navigation', { name: 'Footer' })
      expect(nav.compareDocumentPosition(legal) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
      expect(nav.contains(legal)).toBe(false)
      // Outside a `nav`, Safari drops a list-style-none list's semantics without the explicit role.
      expect(legal).toHaveAttribute('role', 'list')
    })

    it('rings its links with the library focus ring', () => {
      columned()
      const footer = screen.getByRole('contentinfo')
      for (const link of within(footer).getAllByRole('link')) {
        expect(link).toHaveClass('focus-v-ring_outside')
      }
    })

    it('is dark only with footerTone dark, over the nightfall background', () => {
      const { rerender } = columned()
      expect(screen.getByRole('contentinfo')).not.toHaveClass('dark')
      rerender(
        <SiteLayout {...base} footerNav={footerNav} footerTone="dark">
          x
        </SiteLayout>,
      )
      expect(screen.getByRole('contentinfo')).toHaveClass('dark', 'bg_nightfall')
    })

    it('centres its content with the header gutters when contained', () => {
      columned({ contained: true })
      const row = screen.getByRole('contentinfo').firstElementChild
      expect(row).toHaveClass('max-w_72rem', 'mx_auto', 'px_4', 'md:px_7')
    })

    it('gives the one-row footer when every group is empty, and ignores footerTone there', () => {
      columned({ footerNav: [{ title: 'Empty', links: [] }], footerTone: 'dark' })
      expect(screen.queryByRole('navigation', { name: 'Footer' })).not.toBeInTheDocument()
      expect(screen.getByRole('contentinfo')).not.toHaveClass('dark')
      expect(screen.getByRole('contentinfo')).toHaveClass('d_flex')
    })

    it('renders its links through linkComponent', () => {
      const seen: string[] = []
      const Custom: LinkComponent = ({ href, children, ...rest }) => {
        seen.push(href)
        return (
          <a href={href} {...rest}>
            {children}
          </a>
        )
      }
      columned({ linkComponent: Custom })
      expect(seen).toEqual(expect.arrayContaining(['/home', '/console', '/privacy']))
    })
  })

  it('renders no footer when content is fill', () => {
    render(
      <SiteLayout {...base} content="fill">
        <p>Body</p>
      </SiteLayout>,
    )
    expect(screen.queryByRole('contentinfo')).not.toBeInTheDocument()
    expect(screen.getByRole('main')).toHaveTextContent('Body')
  })

  it('renders the brand and nav through linkComponent', () => {
    const seen: string[] = []
    const Link: LinkComponent = ({ href, ...props }) => {
      seen.push(String(href))
      return <a href={href} {...props} />
    }
    render(
      <SiteLayout {...base} linkComponent={Link} nav={[{ label: 'Posts', href: '/blog' }]}>
        x
      </SiteLayout>,
    )
    expect(seen).toEqual(expect.arrayContaining(['/home', '/blog']))
  })
})

// jsdom does not implement navigation: a link that cancels its own click keeps the output clean.
const NoNavLink: LinkComponent = ({ href, onClick, ...props }) => (
  <a
    href={href}
    {...props}
    onClick={(event) => {
      event.preventDefault()
      onClick?.(event)
    }}
  />
)

describe('SiteLayout phone menu', () => {
  const nav = [
    { label: 'Posts', href: '/blog', current: true },
    { label: 'About', href: '/about' },
  ]

  it('has no menu button without nav items and menuActions', () => {
    render(<SiteLayout {...base}>x</SiteLayout>)
    expect(screen.queryByRole('button', { name: 'Open menu' })).not.toBeInTheDocument()
  })

  it('opens the links in a drawer, in order, with the current one marked and no search', async () => {
    const user = userEvent.setup()
    render(
      <SiteLayout {...base} nav={nav} search={<input aria-label="Find" />}>
        x
      </SiteLayout>,
    )
    await user.click(screen.getByRole('button', { name: 'Open menu' }))
    const dialog = await screen.findByRole('dialog', { name: 'Menu' })
    expect(within(dialog).getByText('Menu')).toBeVisible()
    expect(within(dialog).getByRole('button', { name: 'Close menu' })).toBeInTheDocument()
    const links = within(within(dialog).getByRole('navigation', { name: 'Site' })).getAllByRole(
      'link',
    )
    expect(links.map((a) => a.textContent)).toEqual(['Posts', 'About'])
    expect(links[0]).toHaveAttribute('aria-current', 'page')
    expect(links[1]).not.toHaveAttribute('aria-current')
    expect(within(dialog).queryByLabelText('Find')).not.toBeInTheDocument()
  })

  it('renders menuActions in the drawer, not in the bar', async () => {
    const user = userEvent.setup()
    render(
      <SiteLayout {...base} menuActions={<button>Sign in</button>}>
        x
      </SiteLayout>,
    )
    expect(within(screen.getByRole('banner')).queryByText('Sign in')).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Open menu' }))
    const dialog = await screen.findByRole('dialog')
    expect(within(dialog).getByRole('button', { name: 'Sign in' })).toBeInTheDocument()
    expect(within(dialog).queryByRole('navigation')).not.toBeInTheDocument()
  })

  it('marks the actions box when actionsFrom is md', () => {
    const { rerender } = render(
      <SiteLayout {...base} actions={<button>Act</button>}>
        x
      </SiteLayout>,
    )
    expect(document.querySelector('[data-actions-from]')).toBeNull()
    rerender(
      <SiteLayout {...base} actions={<button>Act</button>} actionsFrom="md">
        x
      </SiteLayout>,
    )
    expect(
      screen.getByRole('button', { name: 'Act' }).closest('[data-actions-from="md"]'),
    ).not.toBeNull()
  })

  it('closes when a link is activated', async () => {
    const user = userEvent.setup()
    render(
      <SiteLayout {...base} nav={nav} linkComponent={NoNavLink}>
        x
      </SiteLayout>,
    )
    await user.click(screen.getByRole('button', { name: 'Open menu' }))
    const dialog = await screen.findByRole('dialog')
    await user.click(within(dialog).getByRole('link', { name: 'About' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
  })

  it('closes when a link in menuActions is activated, and stays open for a button', async () => {
    const user = userEvent.setup()
    render(
      <SiteLayout
        {...base}
        nav={nav}
        menuActions={
          <>
            <button type="button">Sign in</button>
            <NoNavLink href="/careers">
              <span>See open roles</span>
            </NoNavLink>
          </>
        }
      >
        x
      </SiteLayout>,
    )
    await user.click(screen.getByRole('button', { name: 'Open menu' }))
    let dialog = await screen.findByRole('dialog')
    await user.click(within(dialog).getByRole('button', { name: 'Sign in' }))
    expect(screen.getByRole('dialog')).toBeInTheDocument()
    // A click on a node inside the link counts as the link's.
    await user.click(within(dialog).getByText('See open roles'))
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    await user.click(screen.getByRole('button', { name: 'Open menu' }))
    dialog = await screen.findByRole('dialog')
    expect(within(dialog).getByRole('link', { name: 'See open roles' })).toBeInTheDocument()
  })

  it('rings the menu links with the library focus ring and pads its header logically', async () => {
    const user = userEvent.setup()
    render(
      <SiteLayout {...base} nav={nav}>
        x
      </SiteLayout>,
    )
    await user.click(screen.getByRole('button', { name: 'Open menu' }))
    const dialog = await screen.findByRole('dialog')
    for (const link of within(dialog).getAllByRole('link')) {
      expect(link).toHaveClass('focus-v-ring_inside')
      expect(link.className).not.toContain('colorPalette.default')
    }
    const header = dialog.querySelector('[data-slot="header"]')!
    expect(header).toHaveClass('ps_4', 'pe_3')
    expect(header.className).not.toMatch(/\bp[lr]_/)
  })

  it('closes when the viewport reaches md', async () => {
    const listeners = new Set<() => void>()
    const original = window.matchMedia
    window.matchMedia = (query: string) => {
      const list = matchMediaStub(query)
      list.addEventListener = (_type: string, listener: unknown) =>
        listeners.add(listener as () => void)
      list.removeEventListener = (_type: string, listener: unknown) =>
        listeners.delete(listener as () => void)
      return list
    }
    try {
      setMediaMatches(MEDIA_MD, false)
      const user = userEvent.setup()
      render(
        <SiteLayout {...base} nav={nav}>
          x
        </SiteLayout>,
      )
      await user.click(screen.getByRole('button', { name: 'Open menu' }))
      expect(await screen.findByRole('dialog')).toBeInTheDocument()
      setMediaMatches(MEDIA_MD, true)
      act(() => listeners.forEach((listener) => listener()))
      await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    } finally {
      window.matchMedia = original
    }
  })
})

/**
 * An IntersectionObserver that, like the browser's, reports each target once when it is observed and
 * again whenever the test moves the hero's end: `below` the bar's lower edge, or `above` it. The
 * bar's lower edge is at 56 px.
 */
function fakeIntersectionObserver(initial: 'above' | 'below') {
  let position = initial
  const observers = new Set<FakeObserver>()
  const entry = (target: Element) =>
    ({
      target,
      isIntersecting: position === 'below',
      boundingClientRect: { top: position === 'below' ? 300 : -40 },
      rootBounds: { top: 56 },
    }) as unknown as IntersectionObserverEntry
  class FakeObserver {
    readonly targets = new Set<Element>()
    constructor(private readonly callback: IntersectionObserverCallback) {}
    observe(target: Element) {
      observers.add(this)
      this.targets.add(target)
      this.callback([entry(target)], this as unknown as IntersectionObserver)
    }
    unobserve(target: Element) {
      this.targets.delete(target)
    }
    disconnect() {
      this.targets.clear()
      observers.delete(this)
    }
    takeRecords() {
      return []
    }
    report() {
      for (const target of this.targets)
        this.callback([entry(target)], this as unknown as IntersectionObserver)
    }
  }
  vi.stubGlobal('IntersectionObserver', FakeObserver)
  return {
    /** Moves the hero's end and reports it to every live observer. */
    move(next: 'above' | 'below') {
      position = next
      act(() => observers.forEach((observer) => observer.report()))
    },
  }
}

describe('SiteLayout header modes', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  const hero = (
    <section>
      <h1>Hello</h1>
      <SiteHeroEnd />
    </section>
  )

  it('renders the static bar by default, with no clear or scrolled state', () => {
    render(<SiteLayout {...base}>{hero}</SiteLayout>)
    const banner = screen.getByRole('banner')
    expect(banner).toHaveAttribute('data-header', 'static')
    expect(banner).not.toHaveAttribute('data-clear')
    expect(banner).not.toHaveAttribute('data-scrolled')
    expect(banner).not.toHaveClass('dark')
    expect(screen.getByRole('main')).not.toHaveClass('scr-mt_14')
  })

  it('sticky keeps the solid bar, even over a marked hero, and marks it once the page scrolls', () => {
    fakeIntersectionObserver('below')
    render(
      <SiteLayout {...base} header="sticky">
        {hero}
      </SiteLayout>,
    )
    const banner = screen.getByRole('banner')
    expect(banner).toHaveAttribute('data-header', 'sticky')
    expect(banner).not.toHaveAttribute('data-clear')
    expect(banner).not.toHaveClass('dark')
    expect(banner).not.toHaveAttribute('data-scrolled')
    const scrollY = vi.spyOn(window, 'scrollY', 'get').mockReturnValue(120)
    try {
      act(() => {
        window.dispatchEvent(new Event('scroll'))
      })
      expect(banner).toHaveAttribute('data-scrolled')
    } finally {
      scrollY.mockRestore()
    }
    act(() => {
      window.dispatchEvent(new Event('scroll'))
    })
    expect(banner).not.toHaveAttribute('data-scrolled')
  })

  it('overlay with a SiteHeroEnd child is clear and forced dark initially', () => {
    fakeIntersectionObserver('below')
    render(
      <SiteLayout {...base} header="overlay">
        {hero}
      </SiteLayout>,
    )
    const banner = screen.getByRole('banner')
    expect(banner).toHaveAttribute('data-header', 'overlay')
    expect(banner).toHaveAttribute('data-clear')
    expect(banner).toHaveClass('dark')
  })

  it('pins an overlay bar only once it is measured; sticky is pinned from the server HTML', () => {
    // Unmeasured, `position: relative` (the same space in the flow as `sticky`) beats the pinned
    // variant's `position: sticky`: without script the clear bar scrolls away with the hero.
    const unpinned = '[&:not([data-measured])]:pos_relative'
    const host = document.createElement('div')
    host.innerHTML = renderToString(
      <SiteLayout {...base} header="overlay">
        {hero}
      </SiteLayout>,
    )
    const server = host.querySelector('header')!
    expect(server).not.toHaveAttribute('data-measured')
    expect(server).toHaveClass('pos_sticky', unpinned)
    host.innerHTML = renderToString(
      <SiteLayout {...base} header="sticky">
        {hero}
      </SiteLayout>,
    )
    expect(host.querySelector('header')).toHaveClass('pos_sticky')
    expect(host.querySelector('header')).not.toHaveClass(unpinned)

    fakeIntersectionObserver('above')
    render(
      <SiteLayout {...base} header="overlay">
        {hero}
      </SiteLayout>,
    )
    expect(screen.getByRole('banner')).toHaveAttribute('data-measured')
  })

  it('overlay gives outline buttons a light border in the clear look only', () => {
    const clearOutline = (header: HTMLElement) =>
      header.className
        .split(/\s+/)
        .filter((name) => name.includes('data-clear') && name.includes('outline-border'))
    fakeIntersectionObserver('below')
    const { unmount } = render(
      <SiteLayout {...base} header="overlay">
        {hero}
      </SiteLayout>,
    )
    expect(clearOutline(screen.getByRole('banner'))).toHaveLength(1)
    unmount()
    render(
      <SiteLayout {...base} header="sticky">
        {hero}
      </SiteLayout>,
    )
    expect(screen.getByRole('banner').className).not.toContain('outline-border')
  })

  it('overlay starts solid when the hero has already scrolled above the bar (a page opened at a hash)', () => {
    fakeIntersectionObserver('above')
    render(
      <SiteLayout {...base} header="overlay">
        {hero}
      </SiteLayout>,
    )
    const banner = screen.getByRole('banner')
    expect(banner).not.toHaveAttribute('data-clear')
    expect(banner).not.toHaveClass('dark')
  })

  it('overlay without a SiteHeroEnd is solid', () => {
    fakeIntersectionObserver('below')
    render(
      <SiteLayout {...base} header="overlay">
        <h1>No hero</h1>
      </SiteLayout>,
    )
    const banner = screen.getByRole('banner')
    expect(banner).not.toHaveAttribute('data-clear')
    expect(banner).not.toHaveClass('dark')
  })

  it('follows the hero end across the bar: above makes it solid, below clear again', () => {
    const observer = fakeIntersectionObserver('below')
    render(
      <SiteLayout {...base} header="overlay">
        {hero}
      </SiteLayout>,
    )
    const banner = screen.getByRole('banner')
    expect(banner).toHaveAttribute('data-clear')
    observer.move('above')
    expect(banner).not.toHaveAttribute('data-clear')
    expect(banner).not.toHaveClass('dark')
    observer.move('below')
    expect(banner).toHaveAttribute('data-clear')
    expect(banner).toHaveClass('dark')
  })

  it('re-evaluates when the children change: no hero is solid, a hero again is clear', async () => {
    fakeIntersectionObserver('below')
    const { rerender } = render(
      <SiteLayout {...base} header="overlay">
        {hero}
      </SiteLayout>,
    )
    const banner = screen.getByRole('banner')
    expect(banner).toHaveAttribute('data-clear')
    await act(async () => {
      rerender(
        <SiteLayout {...base} header="overlay">
          <h1>No hero</h1>
        </SiteLayout>,
      )
    })
    expect(banner).not.toHaveAttribute('data-clear')
    expect(banner).not.toHaveClass('dark')
    await act(async () => {
      rerender(
        <SiteLayout {...base} header="overlay">
          {hero}
        </SiteLayout>,
      )
    })
    expect(banner).toHaveAttribute('data-clear')
    expect(banner).toHaveClass('dark')
  })

  it('leaves clearing a pinned bar to the theme: main sets no scroll margin of its own', () => {
    // The preset's global rule pads the document by the bar's height whenever a `data-header`
    // of `sticky` or `overlay` is on the page; a margin here as well would add up with it.
    for (const header of ['sticky', 'overlay'] as const) {
      const { unmount } = render(
        <SiteLayout {...base} header={header}>
          x
        </SiteLayout>,
      )
      expect(screen.getByRole('banner')).toHaveAttribute('data-header', header)
      expect(screen.getByRole('main').className).not.toContain('scr-mt')
      unmount()
    }
  })

  it('content="fill" ignores header', () => {
    fakeIntersectionObserver('below')
    render(
      <SiteLayout {...base} header="overlay" content="fill">
        {hero}
      </SiteLayout>,
    )
    const banner = screen.getByRole('banner')
    expect(banner).toHaveAttribute('data-header', 'static')
    expect(banner).not.toHaveAttribute('data-clear')
    expect(banner).not.toHaveClass('dark')
  })

  it('before any script, an overlay bar is forced dark and unmeasured, so CSS picks its look', () => {
    const overlay = renderToString(
      <SiteLayout {...base} header="overlay">
        {hero}
      </SiteLayout>,
    )
    const host = document.createElement('div')
    host.innerHTML = overlay
    const header = host.querySelector('header')!
    expect(header).toHaveAttribute('data-header', 'overlay')
    expect(header).toHaveClass('dark')
    expect(header).not.toHaveAttribute('data-clear')
    expect(header).not.toHaveAttribute('data-measured')
    host.innerHTML = renderToString(
      <SiteLayout {...base} header="sticky">
        {hero}
      </SiteLayout>,
    )
    expect(host.querySelector('header')).not.toHaveClass('dark')
  })

  it('renders SiteHeroEnd as a zero-height marker hidden from assistive technology', () => {
    render(<SiteHeroEnd />)
    const marker = document.querySelector('[data-site-hero-end]')
    expect(marker).toHaveAttribute('aria-hidden', 'true')
    expect(marker).toHaveClass('h_0')
    expect(marker).toBeEmptyDOMElement()
  })

  it('contained marks both inner rows', () => {
    const { rerender } = render(<SiteLayout {...base}>x</SiteLayout>)
    // Not contained: the header and the footer are the rows themselves, as before.
    expect(screen.getByRole('banner')).toHaveClass('d_flex', 'gap_6', 'px_4', 'md:px_7')
    expect(screen.getByRole('banner').firstElementChild).toHaveTextContent('Skip to content')
    expect(screen.getByRole('contentinfo')).toHaveClass('d_flex', 'px_4', 'md:px_7')
    expect(document.querySelector('.max-w_72rem')).toBeNull()
    rerender(
      <SiteLayout {...base} contained>
        x
      </SiteLayout>,
    )
    for (const landmark of [screen.getByRole('banner'), screen.getByRole('contentinfo')]) {
      expect(landmark).not.toHaveClass('d_flex')
      expect(landmark).not.toHaveClass('px_4')
      const row = landmark.firstElementChild
      expect(row).toHaveClass('max-w_72rem', 'mx_auto', 'd_flex', 'px_4', 'md:px_7')
    }
    expect(within(screen.getByRole('banner')).getByText('Skip to content')).toBeInTheDocument()
  })
})
