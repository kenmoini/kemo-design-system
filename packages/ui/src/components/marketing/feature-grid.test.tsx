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

  it('accepts every column count and survives duplicate titles', () => {
    for (const columns of [2, 3, 4] as const) {
      const { container, unmount } = render(
        <FeatureGrid
          columns={columns}
          items={[
            { title: 'Same', description: 'a' },
            { title: 'Same', description: 'b' },
          ]}
        />,
      )
      expect(container.querySelectorAll('li')).toHaveLength(2)
      unmount()
    }
  })
})
