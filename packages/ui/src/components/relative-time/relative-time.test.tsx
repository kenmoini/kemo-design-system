import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { RelativeTime } from './relative-time'

describe('RelativeTime', () => {
  it('renders dateTime, title and the prefixed relative text', () => {
    render(<RelativeTime iso="2026-11-12T10:00:00Z" now="2026-11-12T12:00:00Z" prefix="Active" />)
    const el = screen.getByText('Active 2 h ago')
    expect(el.tagName).toBe('TIME')
    expect(el).toHaveAttribute('datetime', '2026-11-12T10:00:00Z')
    expect(el).toHaveAttribute('title', '12 Nov 2026, 10:00 UTC')
  })
})
