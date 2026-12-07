import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { TeamGrid, initialsOf, presetFor } from './team-grid'

const PINNED: Record<string, number> = { 'Priya Raman': 5, 'Luis Ferreira': 4, 'Dan Okafor': 4 }

describe('presetFor and initialsOf', () => {
  it('picks the same preset for the same name, always within 1 to 6', () => {
    for (const name of ['Priya Raman', 'Luis Ferreira', 'Dan Okafor', 'X', '']) {
      expect(presetFor(name)).toBe(presetFor(name))
      expect(presetFor(name)).toBeGreaterThanOrEqual(1)
      expect(presetFor(name)).toBeLessThanOrEqual(6)
    }
    for (const [name, preset] of Object.entries(PINNED)) expect(presetFor(name)).toBe(preset)
  })

  it('derives the first letters of the first and last name', () => {
    expect(initialsOf('Priya Raman')).toBe('PR')
    expect(initialsOf('Mei  Ana Tanaka')).toBe('MT')
    expect(initialsOf('Madonna')).toBe('M')
    expect(initialsOf('')).toBe('')
  })
})

describe('TeamGrid', () => {
  const people = [
    { name: 'Priya Raman', role: 'Co-founder, CEO', location: 'Lisbon' },
    { name: 'Luis Ferreira', role: 'Co-founder, CTO', initials: 'LUF', cover: 3 as const },
  ]

  it('is a list with the name, then role and place, per person', () => {
    render(<TeamGrid people={people} />)
    expect(screen.getAllByRole('listitem')).toHaveLength(2)
    expect(screen.getByText('Priya Raman')).toBeInTheDocument()
    expect(screen.getByText('Co-founder, CEO · Lisbon')).toBeInTheDocument()
    expect(screen.getByText('Co-founder, CTO')).toBeInTheDocument()
  })

  it('shows derived or given initials, hidden from assistive technology', () => {
    render(<TeamGrid people={people} />)
    expect(screen.getByText('PR')).toHaveAttribute('aria-hidden', 'true')
    expect(screen.getByText('LUF')).toHaveAttribute('aria-hidden', 'true')
  })

  it('uses the given preset and picks the same one on every render', () => {
    const a = render(<TeamGrid people={people} />)
    const first = [...a.container.querySelectorAll('[data-preset]')].map((e) =>
      e.getAttribute('data-preset'),
    )
    expect(first[1]).toBe('3')
    a.unmount()
    const b = render(<TeamGrid people={people} />)
    const second = [...b.container.querySelectorAll('[data-preset]')].map((e) =>
      e.getAttribute('data-preset'),
    )
    expect(second).toEqual(first)
  })

  it('swaps in an image with its alt and drops the initials', () => {
    render(
      <TeamGrid
        people={[
          {
            name: 'Dan Okafor',
            role: 'Engineer',
            image: { src: '/dan.png', alt: 'Dan at a desk' },
          },
        ]}
      />,
    )
    expect(screen.getByRole('img', { name: 'Dan at a desk' })).toHaveAttribute('src', '/dan.png')
    expect(screen.queryByText('DO')).not.toBeInTheDocument()
  })

  it('renders nothing for an empty list and survives duplicate names', () => {
    const { container, rerender } = render(<TeamGrid people={[]} />)
    expect(container).toBeEmptyDOMElement()
    rerender(
      <TeamGrid
        people={[
          { name: 'Sam Lee', role: 'a' },
          { name: 'Sam Lee', role: 'b' },
        ]}
      />,
    )
    expect(screen.getAllByRole('listitem')).toHaveLength(2)
  })

  it('shows everyone at every width by default: no tile is hidden by position', () => {
    const people = Array.from({ length: 8 }, (_, i) => ({ name: `Person ${i}`, role: 'r' }))
    const { container } = render(<TeamGrid people={people} />)
    expect(container.querySelector('ul')!.className).not.toContain('nth-child')
  })

  it('with trim, only hides extra tiles (never re-shows): two range-condition rules', () => {
    const people = Array.from({ length: 8 }, (_, i) => ({ name: `Person ${i}`, role: 'r' }))
    const { container } = render(<TeamGrid people={people} trim />)
    const classes = container.querySelector('ul')!.className.split(/\s+/)
    const nth = classes.filter((c) => c.includes('nth-child'))
    expect(nth.sort()).toEqual([
      '[&_>_li:nth-child(n_+_5)]:mdDown:d_none',
      '[&_>_li:nth-child(n_+_7)]:lgDown:d_none',
    ])
    expect(nth.some((c) => c.includes('d_block'))).toBe(false)
  })

  it('sets the role and place line in fg.muted', () => {
    render(<TeamGrid people={people} />)
    expect(screen.getByText('Co-founder, CEO · Lisbon')).toHaveClass('c_fg.muted')
  })
})
