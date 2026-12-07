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

  it('gives outline buttons a light border on night only', () => {
    const outline = '--colors-color-palette-outline-border'
    const { container, rerender } = render(<Hero title="T" />)
    expect(container.firstElementChild!.className).toContain(outline)
    rerender(<Hero title="T" tone="plain" />)
    expect(container.firstElementChild!.className).not.toContain(outline)
  })

  it('renders without eyebrow, lede or actions', () => {
    render(<Hero title="Only" />)
    expect(screen.getByRole('heading', { level: 1, name: 'Only' })).toBeInTheDocument()
  })

  it('marks its end for the overlay bar only on night: a plain hero gets the solid bar', () => {
    const { container, rerender } = render(<Hero title="T" />)
    expect(container.querySelector('[data-site-hero-end]')).toBeInTheDocument()
    rerender(<Hero title="T" tone="plain" />)
    expect(container.querySelector('[data-site-hero-end]')).toBeNull()
    expect(container.querySelector('.dark')).toBeNull()
  })

  it('aligns to the start', () => {
    const { container } = render(<Hero title="T" align="start" actions={<a href="/x">Go</a>} />)
    expect(container.querySelector('[class*="ta_start"]')).not.toBeNull()
    expect(container.querySelector('[class*="ai_flex-start"]')).not.toBeNull()
    expect(container.querySelector('[class*="ta_center"]')).toBeNull()
  })

  it('has deep bottom padding only when overlap is set', () => {
    const { container, rerender } = render(<Hero title="T" overlap />)
    expect(container.firstElementChild!.className).toContain('pb_24')
    expect(container.firstElementChild!.className).toContain('md:pb_32')
    rerender(<Hero title="T" />)
    const cls = container.firstElementChild!.className
    expect(cls).not.toContain('pb_24')
    expect(cls).toContain('pb_12')
    expect(cls).toContain('md:pb_16')
    expect(container.querySelector('[data-site-hero-end]')).toBeInTheDocument()
  })
})
