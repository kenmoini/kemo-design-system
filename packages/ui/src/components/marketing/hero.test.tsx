import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { Hero } from './hero'

describe('Hero', () => {
  it('renders one h1 with its eyebrow, lede and actions, then the hero-end marker', () => {
    const { container } = render(
      <Hero
        eyebrow="About"
        title="We build"
        lede="A small team."
        actions={<a href="/x">Open roles</a>}
      />,
    )
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1)
    expect(screen.getByText('About')).toBeInTheDocument()
    expect(screen.getByText('A small team.')).toBeInTheDocument()
    const link = screen.getByRole('link', { name: 'Open roles' })
    const marker = container.querySelector('[data-site-hero-end]')!
    expect(marker).toBeInTheDocument()
    expect(link.compareDocumentPosition(marker) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  })

  it('is forced dark for night and not for plain', () => {
    const { container, rerender } = render(<Hero title="T" />)
    expect(container.firstElementChild).toHaveClass('dark')
    rerender(<Hero title="T" tone="plain" />)
    expect(container.firstElementChild).not.toHaveClass('dark')
  })

  it('renders without eyebrow, lede or actions', () => {
    render(<Hero title="Only" />)
    expect(screen.getByRole('heading', { level: 1, name: 'Only' })).toBeInTheDocument()
  })
})
