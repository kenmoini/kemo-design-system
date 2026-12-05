import { render, screen, within } from '@testing-library/react'
import type { ComponentProps } from 'react'
import { describe, expect, it } from 'vitest'
import { RouteTabs } from './route-tabs'

const tabs = [
  { id: 'one', label: 'One' },
  { id: 'two', label: 'Two' },
  { id: 'three', label: 'Three' },
]
const href = (id: string) => `/x/${id}`

describe('RouteTabs', () => {
  it('renders one link tab per entry, pointing at tabHref', () => {
    render(
      <RouteTabs tabs={tabs} activeTab="one" tabHref={href}>
        body
      </RouteTabs>,
    )
    const rendered = screen.getAllByRole('tab')
    expect(rendered).toHaveLength(3)
    rendered.forEach((tab, i) => {
      expect(tab.tagName).toBe('A')
      expect(tab).toHaveAttribute('href', href(tabs[i]!.id))
    })
  })

  it('marks the active tab selected and renders children in the panel', () => {
    render(
      <RouteTabs tabs={tabs} activeTab="two" tabHref={href}>
        <p>panel content</p>
      </RouteTabs>,
    )
    expect(screen.getByRole('tab', { name: 'Two' })).toHaveAttribute('aria-selected', 'true')
    expect(screen.getByRole('tab', { name: 'One' })).toHaveAttribute('aria-selected', 'false')
    expect(within(screen.getByRole('tabpanel')).getByText('panel content')).toBeInTheDocument()
  })

  it('renders each tab through the host link component', () => {
    const Custom = (props: ComponentProps<'a'>) => <a data-custom="yes" {...props} />
    render(
      <RouteTabs tabs={tabs} activeTab="one" tabHref={href} linkComponent={Custom}>
        body
      </RouteTabs>,
    )
    screen.getAllByRole('tab').forEach((tab) => expect(tab).toHaveAttribute('data-custom', 'yes'))
  })

  it('selects nothing for an unknown tab but still shows the children', () => {
    render(
      <RouteTabs tabs={tabs} activeTab="missing" tabHref={href}>
        <p>fallback body</p>
      </RouteTabs>,
    )
    expect(screen.getAllByRole('tab')).toHaveLength(3)
    screen
      .getAllByRole('tab')
      .forEach((tab) => expect(tab).toHaveAttribute('aria-selected', 'false'))
    expect(screen.getByText('fallback body')).toBeInTheDocument()
  })
})
