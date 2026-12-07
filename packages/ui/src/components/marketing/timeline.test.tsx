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

  // A two-value spacing string ('5 0') is emitted as unitless numbers (5px 0), not two tokens.
  it('spaces each milestone with single-value paddings', () => {
    const { container } = render(<Timeline items={[{ label: '2019', text: 'Founded.' }]} />)
    const classes = container.querySelector('li')!.className.split(/\s+/)
    expect(classes).toEqual(expect.arrayContaining(['pb_4', 'md:pb_0', 'pt_0', 'md:pt_5']))
    expect(classes.filter((name) => /(^|:)py_/.test(name))).toEqual([])
  })
})
