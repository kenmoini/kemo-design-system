import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { SectionHeading } from './section-heading'

describe('SectionHeading', () => {
  it('renders an h2 carrying the id, with eyebrow, description and actions', () => {
    render(
      <SectionHeading
        id="values"
        eyebrow="Values"
        title="What we hold to"
        description="Three things."
        actions={<button type="button">All</button>}
      />,
    )
    const h2 = screen.getByRole('heading', { level: 2, name: 'What we hold to' })
    expect(h2).toHaveAttribute('id', 'values')
    expect(screen.getByText('Values')).toBeInTheDocument()
    // The eyebrow is small text, so it takes the muted colour (readable), not the subtle one.
    expect(screen.getByText('Values')).toHaveClass('c_fg.muted')
    expect(screen.getByText('Values')).not.toHaveClass('c_fg.subtle')
    expect(screen.getByText('Three things.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'All' })).toBeInTheDocument()
  })

  it('renders only the title when nothing else is given', () => {
    render(<SectionHeading title="Alone" align="center" />)
    expect(screen.getByRole('heading', { level: 2, name: 'Alone' })).toBeInTheDocument()
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
  })
})
