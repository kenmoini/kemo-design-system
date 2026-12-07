import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { MarketingSection } from './marketing-section'

describe('MarketingSection', () => {
  it('renders a section with its id and children, forwarding other props', () => {
    const { container } = render(
      <MarketingSection id="story" aria-label="Story">
        <p>Hello</p>
      </MarketingSection>,
    )
    const section = container.querySelector('section')!
    expect(section).toHaveAttribute('id', 'story')
    expect(screen.getByText('Hello')).toBeInTheDocument()
    expect(screen.getByLabelText('Story')).toBe(section)
  })
})
