import { act, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { HouseIcon, RocketIcon } from 'lucide-react'
import { describe, expect, it } from 'vitest'
import { matchMediaStub, setMediaMatches } from '../../test/media'
import { AppShell } from './app-shell'
import { PageFooter } from './page-footer'
import { SideNav } from './side-nav'
import { TopBar } from './top-bar'
import type { NavGroup } from './types'

const MD = '(min-width: 48em)'
const LG = '(min-width: 64em)'

const groups: NavGroup[] = [
  {
    label: 'Platform',
    items: [
      { id: 'overview', label: 'Overview', icon: <HouseIcon />, href: '#overview', active: true },
      {
        id: 'deployments',
        label: 'Deployments',
        icon: <RocketIcon />,
        href: '#deployments',
        badge: 12,
      },
    ],
  },
]

function renderShell(props: { defaultCollapsed?: boolean; content?: 'page' | 'fill' } = {}) {
  return render(
    <AppShell
      {...props}
      topBar={
        <TopBar
          brand={{ name: 'Acme Console' }}
          account={{ initials: 'KM', name: 'Ken Moini', menu: [{ label: 'Sign out' }] }}
        />
      }
      sideNav={<SideNav groups={groups} />}
      footer={
        <PageFooter
          product="Acme Console"
          version="v1.4.2"
          status={{ tone: 'good', text: 'All systems normal' }}
          links={[{ label: 'Docs', href: '#docs' }]}
        />
      }
    >
      <h1>Overview</h1>
    </AppShell>,
  )
}

describe('AppShell', () => {
  it('renders the four landmarks', () => {
    setMediaMatches(MD, true)
    setMediaMatches(LG, true)
    renderShell()
    expect(screen.getByRole('banner')).toHaveTextContent('Acme Console')
    expect(screen.getByRole('navigation', { name: 'Primary' })).toHaveAttribute(
      'data-rail',
      'false',
    )
    expect(screen.getByRole('main')).toHaveAttribute('id', 'main')
    expect(screen.getByRole('main')).toHaveTextContent('Overview')
    expect(screen.getByRole('contentinfo')).toHaveTextContent('All systems normal')
  })

  it('skip link is the first tab stop', async () => {
    const user = userEvent.setup()
    renderShell()
    await user.tab()
    const skip = screen.getByRole('link', { name: 'Skip to content' })
    expect(skip).toHaveFocus()
    expect(skip).toHaveAttribute('href', '#main')
  })

  it('opens the navigation in a drawer below md', async () => {
    setMediaMatches(MD, false)
    const user = userEvent.setup()
    renderShell()
    expect(screen.queryByRole('dialog')).toBeNull()
    await user.click(screen.getByRole('button', { name: 'Open navigation' }))
    const dialog = await screen.findByRole('dialog')
    expect(within(dialog).getByRole('link', { name: 'Overview' })).toHaveAttribute(
      'aria-current',
      'page',
    )
    expect(within(dialog).getByRole('link', { name: /Deployments/ })).toBeInTheDocument()
  })

  it('closes the drawer on Escape', async () => {
    setMediaMatches(MD, false)
    const user = userEvent.setup()
    renderShell()
    await user.click(screen.getByRole('button', { name: 'Open navigation' }))
    expect(await screen.findByRole('dialog')).toBeInTheDocument()
    await user.keyboard('{Escape}')
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
  })

  it('closes the drawer when a nav link is chosen', async () => {
    setMediaMatches(MD, false)
    const user = userEvent.setup()
    renderShell()
    await user.click(screen.getByRole('button', { name: 'Open navigation' }))
    const dialog = await screen.findByRole('dialog')
    await user.click(within(dialog).getByRole('link', { name: /Deployments/ }))
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
  })

  it('renders the rail between md and lg, without the drawer button', () => {
    setMediaMatches(MD, true)
    setMediaMatches(LG, false)
    renderShell()
    expect(screen.getByRole('navigation', { name: 'Primary' })).toHaveAttribute('data-rail', 'true')
    expect(screen.queryByRole('button', { name: 'Open navigation' })).toBeNull()
  })

  it('starts as the icon rail at lg when defaultCollapsed', () => {
    setMediaMatches(MD, true)
    setMediaMatches(LG, true)
    renderShell({ defaultCollapsed: true })
    expect(screen.getByRole('navigation', { name: 'Primary' })).toHaveAttribute('data-rail', 'true')
  })

  it('closes the drawer when the viewport grows past md', async () => {
    // A matchMedia that can fire `change`, which the shared stub never does.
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
      setMediaMatches(MD, false)
      const user = userEvent.setup()
      renderShell()
      await user.click(screen.getByRole('button', { name: 'Open navigation' }))
      expect(await screen.findByRole('dialog')).toBeInTheDocument()
      setMediaMatches(MD, true)
      act(() => listeners.forEach((listener) => listener()))
      await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
      // Back below md the drawer stays closed.
      setMediaMatches(MD, false)
      act(() => listeners.forEach((listener) => listener()))
      expect(screen.queryByRole('dialog')).toBeNull()
    } finally {
      window.matchMedia = original
    }
  })

  it('keeps the page column by default', () => {
    setMediaMatches(MD, true)
    setMediaMatches(LG, true)
    renderShell()
    const main = screen.getByRole('main')
    const column = main.parentElement!
    expect(column).toHaveAttribute('data-content', 'page')
    expect(column.className).toContain('py_6')
    expect(main.className).not.toContain('min-h_0')
    expect(screen.getByText('All systems normal')).toBeInTheDocument()
  })

  it('fills the viewport without padding, gap or footer in fill mode', () => {
    setMediaMatches(MD, true)
    setMediaMatches(LG, true)
    renderShell({ content: 'fill' })
    const main = screen.getByRole('main')
    const column = main.parentElement!
    expect(column).toHaveAttribute('data-content', 'fill')
    expect(column.className).not.toContain('py_6')
    expect(column.className).not.toContain('gap_10')
    expect(column.className).toContain('ov_hidden')
    expect(main).toHaveAttribute('id', 'main')
    expect(main.className).toContain('min-h_0')
    expect(screen.queryByText('All systems normal')).not.toBeInTheDocument()
  })
})
