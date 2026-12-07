import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { Timeline } from './timeline'

describe('Timeline', () => {
  it('is an ordered list with a year then a line per milestone', () => {
    const { container } = render(
      <Timeline
        items={[
          { label: '2019', text: 'Founded.' },
          { label: '2020', text: 'Beta.' },
        ]}
      />,
    )
    const ol = container.querySelector('ol')!
    expect(ol).toHaveAttribute('role', 'list')
    expect(ol.querySelectorAll('li')).toHaveLength(2)
    expect(screen.getByText('2019')).toBeInTheDocument()
    expect(screen.getByText('Beta.')).toBeInTheDocument()
  })

  it('renders nothing for an empty list and survives duplicate labels', () => {
    const { container, rerender } = render(<Timeline items={[]} />)
    expect(container).toBeEmptyDOMElement()
    rerender(
      <Timeline
        items={[
          { label: '2020', text: 'a' },
          { label: '2020', text: 'b' },
        ]}
      />,
    )
    expect(container.querySelectorAll('li')).toHaveLength(2)
  })
})
