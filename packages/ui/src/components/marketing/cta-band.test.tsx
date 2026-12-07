import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { CtaBand } from './cta-band'

describe('CtaBand', () => {
  it('renders an h2, its line and its actions', () => {
    render(
      <CtaBand title="Join us" description="We hire." actions={<a href="/jobs">Open roles</a>} />,
    )
    expect(screen.getByRole('heading', { level: 2, name: 'Join us' })).toBeInTheDocument()
    expect(screen.getByText('We hire.')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Open roles' })).toBeInTheDocument()
  })

  it('is forced dark for night and not for plain', () => {
    const { container, rerender } = render(<CtaBand title="T" />)
    expect(container.querySelector('.dark')).not.toBeNull()
    rerender(<CtaBand title="T" tone="plain" />)
    expect(container.querySelector('.dark')).toBeNull()
  })

  it('gives outline buttons a light border on night only', () => {
    const outline = '[class*="--colors-color-palette-outline-border"]'
    const { container, rerender } = render(<CtaBand title="T" />)
    expect(container.querySelector(`.dark${outline}`)).not.toBeNull()
    rerender(<CtaBand title="T" tone="plain" />)
    expect(container.querySelector(outline)).toBeNull()
  })

  it('keeps actions in the order passed and stacks them reversed below md', () => {
    render(
      <CtaBand
        title="T"
        actions={
          <>
            <a href="/a">Secondary</a>
            <a href="/b">Primary</a>
          </>
        }
      />,
    )
    const links = screen.getAllByRole('link')
    expect(links.map((l) => l.textContent)).toEqual(['Secondary', 'Primary'])
    const wrapper = links[0]!.parentElement!
    expect(wrapper.className).toContain('flex-d_column-reverse')
    expect(wrapper.className).toContain('md:flex-d_row')
  })
})
