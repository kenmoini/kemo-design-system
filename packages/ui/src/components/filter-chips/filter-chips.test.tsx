import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { FilterChips } from './filter-chips'

const options = [
  { id: 'all', label: 'All' },
  { id: 'open', label: 'Open' },
  { id: 'closed', label: 'Closed' },
] as const

describe('FilterChips', () => {
  it('renders one button per option in a group named by the label', () => {
    render(<FilterChips label="Filter" options={options} value="all" onChange={() => {}} />)
    const group = screen.getByRole('group', { name: 'Filter' })
    expect(group.querySelectorAll('button')).toHaveLength(3)
  })

  it('marks only the selected option as pressed', () => {
    render(<FilterChips label="Filter" options={options} value="open" onChange={() => {}} />)
    expect(screen.getByRole('button', { name: 'All' })).toHaveAttribute('aria-pressed', 'false')
    expect(screen.getByRole('button', { name: 'Open' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('button', { name: 'Closed' })).toHaveAttribute('aria-pressed', 'false')
  })

  it('calls onChange with the id of the clicked option', async () => {
    const onChange = vi.fn()
    render(<FilterChips label="Filter" options={options} value="all" onChange={onChange} />)
    await userEvent.click(screen.getByRole('button', { name: 'Closed' }))
    expect(onChange).toHaveBeenCalledWith('closed')
  })

  it('calls onChange for the selected option too; the caller decides', async () => {
    const onChange = vi.fn()
    render(<FilterChips label="Filter" options={options} value="all" onChange={onChange} />)
    await userEvent.click(screen.getByRole('button', { name: 'All' }))
    expect(onChange).toHaveBeenCalledWith('all')
  })

  it('uses the sm size by default and xs when asked', () => {
    const { rerender } = render(
      <FilterChips label="Filter" options={options} value="all" onChange={() => {}} />,
    )
    expect(screen.getByRole('button', { name: 'All' })).toHaveClass('button--size_sm')
    rerender(
      <FilterChips label="Filter" options={options} value="all" onChange={() => {}} size="xs" />,
    )
    expect(screen.getByRole('button', { name: 'All' })).toHaveClass('button--size_xs')
    expect(screen.getByRole('button', { name: 'All' })).not.toHaveClass('button--size_sm')
  })

  it('draws the selected option solid and the others outlined', () => {
    render(<FilterChips label="Filter" options={options} value="open" onChange={() => {}} />)
    const open = screen.getByRole('button', { name: 'Open' })
    const closed = screen.getByRole('button', { name: 'Closed' })
    expect(open).toHaveClass('button--variant_solid')
    expect(open).not.toHaveClass('button--variant_outline')
    expect(closed).toHaveClass('button--variant_outline')
    expect(closed).not.toHaveClass('button--variant_solid')
  })

  it('wraps by default and drops the wrap class with wrap={false}', () => {
    const { rerender } = render(
      <FilterChips label="Filter" options={options} value="all" onChange={() => {}} />,
    )
    expect(screen.getByRole('group').className).toContain('flex-wrap_wrap')
    rerender(
      <FilterChips label="Filter" options={options} value="all" onChange={() => {}} wrap={false} />,
    )
    expect(screen.getByRole('group').className).not.toContain('flex-wrap_wrap')
  })
})
