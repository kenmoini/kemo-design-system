import { render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { FeatureGrid } from './feature-grid'

const items = [
  { icon: <svg data-testid="icon" />, title: 'Calm over clever', description: 'Boring tools.' },
  { title: 'Show the work', description: 'Every change says who.' },
]

describe('FeatureGrid', () => {
  it('is a list of cards with a title and a line, and an optional icon', () => {
    render(<FeatureGrid items={items} />)
    const list = screen.getByRole('list')
    expect(within(list).getAllByRole('listitem')).toHaveLength(2)
    expect(screen.getByText('Calm over clever')).toBeInTheDocument()
    expect(screen.getByText('Every change says who.')).toBeInTheDocument()
    expect(screen.getAllByTestId('icon')).toHaveLength(1)
  })

  it('renders nothing for an empty list', () => {
    const { container } = render(<FeatureGrid items={[]} />)
    expect(container).toBeEmptyDOMElement()
  })

  it('maps columns to the generated class: two, three or four from lg (default four)', () => {
    const two = [
      { title: 'Same', description: 'a' },
      { title: 'Same', description: 'b' },
    ]
    const cls = (columns?: 2 | 3 | 4) => {
      const { container, unmount } = render(<FeatureGrid items={two} columns={columns} />)
      const c = container.querySelector('ul')!.className
      expect(container.querySelectorAll('li')).toHaveLength(2)
      unmount()
      return c
    }
    expect(cls(2)).not.toContain('lg:grid-tc')
    expect(cls(3)).toContain('lg:grid-tc_repeat(3,_1fr)')
    expect(cls(4)).toContain('lg:grid-tc_repeat(4,_1fr)')
    expect(cls()).toContain('lg:grid-tc_repeat(4,_1fr)')
  })
})
