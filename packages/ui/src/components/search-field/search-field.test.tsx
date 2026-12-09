import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { SearchField } from './search-field'

function binding(over = {}) {
  return { value: '', onChange: vi.fn(), onSubmit: vi.fn(), ...over }
}

describe('SearchField', () => {
  it('names the landmark and the searchbox after the placeholder', () => {
    render(<SearchField placeholder="Search jobs" binding={binding()} />)
    expect(screen.getByRole('search', { name: 'Search jobs' })).toBeInTheDocument()
    expect(screen.getByRole('searchbox', { name: 'Search jobs' })).toBeInTheDocument()
  })

  it('lets label override both names', () => {
    render(<SearchField placeholder="Search jobs" label="Find a job" binding={binding()} />)
    expect(screen.getByRole('search', { name: 'Find a job' })).toBeInTheDocument()
    expect(screen.getByRole('searchbox', { name: 'Find a job' })).toBeInTheDocument()
  })

  it('reports typing to binding.onChange', async () => {
    const b = binding()
    render(<SearchField placeholder="Search jobs" binding={b} />)
    await userEvent.type(screen.getByRole('searchbox'), 'a')
    expect(b.onChange).toHaveBeenCalledWith('a')
  })

  it('submits once through binding.onSubmit without navigating', () => {
    const b = binding()
    render(<SearchField placeholder="Search jobs" size="lg" binding={b} />)
    // fireEvent returns false when the event's default was prevented.
    expect(fireEvent.submit(screen.getByRole('search'))).toBe(false)
    expect(b.onSubmit).toHaveBeenCalledTimes(1)
  })

  it('adds a Search button at lg only', () => {
    const { rerender } = render(<SearchField placeholder="Search jobs" binding={binding()} />)
    expect(screen.queryByRole('button', { name: 'Search' })).not.toBeInTheDocument()
    rerender(<SearchField placeholder="Search jobs" size="lg" binding={binding()} />)
    expect(screen.getByRole('button', { name: 'Search' })).toBeInTheDocument()
  })

  describe('md', () => {
    it('fills its container and has no Search button', () => {
      const { rerender } = render(<SearchField placeholder="Search jobs" binding={binding()} />)
      const small = screen.getByRole('search').className
      rerender(<SearchField placeholder="Search jobs" size="md" binding={binding()} />)
      expect(screen.queryByRole('button', { name: 'Search' })).not.toBeInTheDocument()
      const md = screen.getByRole('search').className
      expect(md).toMatch(/\bw_full\b/)
      expect(small).toMatch(/\bw_14rem\b/)
      expect(small).not.toMatch(/\bw_full\b/)
    })

    it('draws a decorative magnifier and no other size does', () => {
      const { container, rerender } = render(
        <SearchField placeholder="Search jobs" size="md" binding={binding()} />,
      )
      expect(container.querySelector('svg[aria-hidden="true"]')).toBeInTheDocument()
      for (const size of ['sm', 'lg'] as const) {
        rerender(<SearchField placeholder="Search jobs" size={size} binding={binding()} />)
        expect(container.querySelector('svg')).not.toBeInTheDocument()
      }
    })
  })

  describe('clear', () => {
    const clear = (onClear = vi.fn()) => ({ label: 'Clear search', onClear })

    it('is absent while the input is empty and present with text', () => {
      const { rerender } = render(
        <SearchField placeholder="Search jobs" size="md" clear={clear()} binding={binding()} />,
      )
      expect(screen.queryByRole('button', { name: 'Clear search' })).not.toBeInTheDocument()
      rerender(
        <SearchField
          placeholder="Search jobs"
          size="md"
          clear={clear()}
          binding={binding({ value: 'eng' })}
        />,
      )
      const button = screen.getByRole('button', { name: 'Clear search' })
      expect(button).toHaveAttribute('type', 'button')
    })

    it('calls onClear once and leaves focus in the input, without submitting', async () => {
      const onClear = vi.fn()
      const b = binding({ value: 'eng' })
      render(<SearchField placeholder="Search jobs" size="md" clear={clear(onClear)} binding={b} />)
      await userEvent.click(screen.getByRole('button', { name: 'Clear search' }))
      expect(onClear).toHaveBeenCalledTimes(1)
      expect(b.onSubmit).not.toHaveBeenCalled()
      expect(screen.getByRole('searchbox')).toHaveFocus()
    })

    it('leaves focus in the input when the host supplies inputRef', async () => {
      const inputRef = { current: null as HTMLInputElement | null }
      render(
        <SearchField
          placeholder="Search jobs"
          size="md"
          clear={clear()}
          binding={binding({ value: 'eng', inputRef })}
        />,
      )
      expect(inputRef.current).toBe(screen.getByRole('searchbox'))
      await userEvent.click(screen.getByRole('button', { name: 'Clear search' }))
      expect(document.activeElement).toBe(inputRef.current)
    })

    it('is ignored at sm and lg: no button and the native glyph stays', () => {
      for (const size of ['sm', 'lg'] as const) {
        const { unmount } = render(
          <SearchField
            placeholder="Search jobs"
            size={size}
            clear={clear()}
            binding={binding({ value: 'eng' })}
          />,
        )
        expect(screen.queryByRole('button', { name: 'Clear search' })).not.toBeInTheDocument()
        expect(screen.getByRole('searchbox').className).not.toMatch(/webkit-search-cancel-button/)
        unmount()
      }
    })

    it('keeps the end padding with or without text, and the start wrapper lets clicks pass', () => {
      const { container, rerender } = render(
        <SearchField placeholder="Search jobs" size="md" clear={clear()} binding={binding()} />,
      )
      const pad = (el: HTMLElement) => el.className.match(/\bpe_9\S*/)?.[0]
      const empty = pad(screen.getByRole('searchbox'))
      expect(empty).toBeTruthy()
      rerender(
        <SearchField
          placeholder="Search jobs"
          size="md"
          clear={clear()}
          binding={binding({ value: 'x' })}
        />,
      )
      expect(pad(screen.getByRole('searchbox'))).toBe(empty)
      expect(container.querySelector('[data-slot=root]')?.className).toMatch(/data-slot=element/)
    })

    it('hides the browser glyph only when given', () => {
      const { rerender } = render(
        <SearchField placeholder="Search jobs" size="md" clear={clear()} binding={binding()} />,
      )
      const withClear = screen.getByRole('searchbox').className
      rerender(<SearchField placeholder="Search jobs" size="md" binding={binding()} />)
      const without = screen.getByRole('searchbox').className
      expect(withClear).not.toBe(without)
      expect(withClear).toMatch(/webkit-search-cancel-button/)
      expect(without).not.toMatch(/webkit-search-cancel-button/)
    })

    it('has no clear button at any size without clear', () => {
      for (const size of ['sm', 'md', 'lg'] as const) {
        const { unmount } = render(
          <SearchField placeholder="Search jobs" size={size} binding={binding({ value: 'x' })} />,
        )
        expect(screen.queryByRole('button', { name: /clear/i })).not.toBeInTheDocument()
        unmount()
      }
    })
  })
})
