import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { StatusBadge } from '../status-badge/status-badge'
import { DetailShell } from './detail-shell'

const base = {
  breadcrumb: [{ label: 'Deployments', href: '/deployments' }, { label: 'checkout-api' }],
  title: 'checkout-api',
  tabs: [
    { id: 'overview', label: 'Overview' },
    { id: 'yaml', label: 'YAML' },
  ],
  activeTab: 'overview',
  tabHref: (id: string) => `/deployments/checkout-api/${id}`,
}

describe('DetailShell', () => {
  it('names the single h1 after the title and the badge as separate words', () => {
    render(
      <DetailShell {...base} badge={<StatusBadge tone="good" label="Available" />}>
        body
      </DetailShell>,
    )
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1)
    expect(screen.getByRole('heading', { level: 1, name: 'checkout-api Available' })).toBeVisible()
  })

  it('names the h1 after the title alone without a badge', () => {
    render(<DetailShell {...base}>body</DetailShell>)
    expect(screen.getByRole('heading', { level: 1, name: 'checkout-api' })).toBeVisible()
  })

  it('renders the context, the actions, the tab strip and the children', () => {
    render(
      <DetailShell {...base} context="prod · default" actions={<button>Delete</button>}>
        <p>the overview</p>
      </DetailShell>,
    )
    expect(screen.getByText('prod · default')).toBeVisible()
    expect(screen.getByRole('button', { name: 'Delete' })).toBeVisible()
    expect(screen.getByRole('tab', { name: 'YAML' })).toHaveAttribute(
      'href',
      '/deployments/checkout-api/yaml',
    )
    expect(screen.getByText('the overview')).toBeVisible()
  })

  it('marks the last breadcrumb item as the current page', () => {
    render(<DetailShell {...base}>body</DetailShell>)
    expect(screen.getByText('checkout-api', { selector: '[aria-current="page"]' })).toBeVisible()
  })
})
