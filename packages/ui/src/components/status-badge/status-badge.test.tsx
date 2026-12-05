import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { StatusBadge } from './status-badge'

describe('StatusBadge', () => {
  it.each(['good', 'warning', 'critical', 'off'] as const)(
    'renders the label and one hidden dot for tone %s',
    (tone) => {
      const { container } = render(<StatusBadge tone={tone} label="Ready" />)
      expect(screen.getByText('Ready')).toBeInTheDocument()
      expect(container.querySelectorAll('[aria-hidden="true"]')).toHaveLength(1)
    },
  )

  it('uses the gray palette for off and the red one for critical', () => {
    const { container, rerender } = render(<StatusBadge tone="off" label="Off" />)
    expect(container.firstElementChild?.className).toContain('color-palette_gray')
    rerender(<StatusBadge tone="critical" label="Down" />)
    expect(container.firstElementChild?.className).toContain('color-palette_red')
  })
})
