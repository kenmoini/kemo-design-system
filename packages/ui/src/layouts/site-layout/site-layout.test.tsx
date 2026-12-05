import { render, screen, within } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import type { LinkComponent } from '../../lib/link-component'
import { SiteLayout } from './site-layout'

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
