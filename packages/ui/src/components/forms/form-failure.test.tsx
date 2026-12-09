import { render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, onTestFinished, vi } from 'vitest'
import { FormFailure } from './form-failure'

describe('FormFailure', () => {
  afterEach(() => {
    delete (HTMLElement.prototype as { scrollIntoView?: unknown }).scrollIntoView
  })

  it("is a group named by its message, in Park's error surface alert, and not an alert role", () => {
    render(<FormFailure message="We could not send it." />)
    const group = screen.getByRole('group', { name: 'We could not send it.' })
    expect(group).toHaveTextContent('We could not send it.')
    expect(group).toHaveClass('alert__root--variant_surface', 'alert__root--status_error')
    expect(group).toHaveAttribute('tabindex', '-1')
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('scrolls into view and takes focus on mount', () => {
    const scrollIntoView = vi.fn()
    Object.defineProperty(HTMLElement.prototype, 'scrollIntoView', {
      configurable: true,
      writable: true,
      value: scrollIntoView,
    })
    const focus = vi.spyOn(HTMLElement.prototype, 'focus')
    // Restored whatever the assertions below do, so the spy never leaks into a later test.
    onTestFinished(() => focus.mockRestore())
    render(<FormFailure message="Down" />)
    const group = screen.getByRole('group', { name: 'Down' })
    expect(group).toHaveFocus()
    expect(scrollIntoView).toHaveBeenCalledTimes(1)
    expect(focus).toHaveBeenCalledTimes(1)
    // Scrolled first, so the focus does not move the page a second time.
    expect(scrollIntoView.mock.invocationCallOrder[0]).toBeLessThan(
      focus.mock.invocationCallOrder[0]!,
    )
    expect(scrollIntoView.mock.contexts[0]).toBe(group)
    expect(scrollIntoView).toHaveBeenCalledWith({ block: 'nearest' })
  })

  it('a second one mounted under a new key takes focus from the first', () => {
    const { rerender } = render(<FormFailure key={1} message="Same" />)
    const first = screen.getByRole('group', { name: 'Same' })
    expect(first).toHaveFocus()
    rerender(<FormFailure key={2} message="Same" />)
    const second = screen.getByRole('group', { name: 'Same' })
    expect(second).not.toBe(first)
    expect(second).toHaveFocus()
  })

  it('renders and focuses without scrollIntoView defined', () => {
    expect('scrollIntoView' in HTMLElement.prototype).toBe(false)
    render(<FormFailure message="Down" />)
    expect(screen.getByRole('group', { name: 'Down' })).toHaveFocus()
  })
})
