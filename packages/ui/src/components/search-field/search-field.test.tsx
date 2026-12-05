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
})
