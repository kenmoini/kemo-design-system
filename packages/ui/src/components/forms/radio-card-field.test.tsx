import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { RadioCardField, type RadioCardOption } from './radio-card-field'

const options: RadioCardOption[] = [
  { value: 'sales', label: 'Sales', description: 'Pricing and plans' },
  { value: 'support', label: 'Support', description: 'Help with an account' },
  { value: 'press', label: 'Press' },
]

function Harness({
  onChange = () => {},
  initial = 'sales',
  ...rest
}: {
  onChange?: (value: string) => void
  initial?: string
  error?: string
  helper?: string
  columns?: 1 | 2
  name?: string
}) {
  const [value, setValue] = useState(initial)
  return (
    <RadioCardField
      label="What is it about?"
      options={options}
      value={value}
      onChange={(next) => {
        setValue(next)
        onChange(next)
      }}
      {...rest}
    />
  )
}

const grid = () =>
  screen.getAllByRole('radio')[0]!.closest('[data-part="item"]')!.parentElement as HTMLElement

describe('RadioCardField', () => {
  it('is a radiogroup named by the label with one radio per option', () => {
    render(<Harness />)
    const group = screen.getByRole('radiogroup', { name: 'What is it about?' })
    expect(group).toBeInTheDocument()
    expect(screen.getAllByRole('radio')).toHaveLength(3)
    expect(screen.getByRole('radio', { name: 'Sales' })).toBeChecked()
    expect(screen.getByRole('radio', { name: 'Support' })).not.toBeChecked()
    expect(screen.getByText('Pricing and plans')).toBeInTheDocument()
  })

  it('gives a radio its description as its accessible description, and none without one', () => {
    render(<Harness />)
    expect(screen.getByRole('radio', { name: 'Sales' })).toHaveAccessibleDescription(
      'Pricing and plans',
    )
    const press = screen.getByRole('radio', { name: 'Press' })
    expect(press).toHaveAccessibleDescription('')
    expect(press).not.toHaveAttribute('aria-describedby')
  })

  it('calls onChange once with the clicked value', async () => {
    const onChange = vi.fn()
    render(<Harness onChange={onChange} />)
    await userEvent.setup().click(screen.getByText('Support'))
    expect(onChange).toHaveBeenCalledTimes(1)
    expect(onChange).toHaveBeenCalledWith('support')
    expect(screen.getByRole('radio', { name: 'Support' })).toBeChecked()
  })

  it('moves the choice with the arrow keys', async () => {
    const onChange = vi.fn()
    const user = userEvent.setup()
    render(<Harness onChange={onChange} />)
    await user.click(screen.getByRole('radio', { name: 'Sales' }))
    await user.keyboard('{ArrowDown}')
    expect(onChange).toHaveBeenLastCalledWith('support')
    expect(screen.getByRole('radio', { name: 'Support' })).toBeChecked()
  })

  it('shows the error as the group description and marks the group invalid', () => {
    render(<Harness error="Pick a topic." />)
    const group = screen.getByRole('radiogroup', { name: 'What is it about?' })
    expect(group).toHaveAccessibleDescription('Pick a topic.')
    expect(group).toHaveAttribute('aria-invalid', 'true')
  })

  it('drops the error description and invalid mark when the error goes', () => {
    const { rerender } = render(<Harness error="Pick a topic." />)
    rerender(<Harness />)
    const group = screen.getByRole('radiogroup')
    expect(group).not.toHaveAccessibleDescription('Pick a topic.')
    expect(group).not.toHaveAttribute('aria-invalid')
  })

  it('describes the group by both the helper and the error', () => {
    render(<Harness helper="Pick the closest." error="Pick a topic." />)
    const group = screen.getByRole('radiogroup')
    expect(group).toHaveAccessibleDescription(/Pick the closest\./)
    expect(group).toHaveAccessibleDescription(/Pick a topic\./)
  })

  it('is valid with no error', () => {
    render(<Harness />)
    expect(screen.getByRole('radiogroup')).not.toHaveAttribute('aria-invalid', 'true')
  })

  it('renders the helper', () => {
    render(<Harness helper="Pick the closest." />)
    expect(screen.getByText('Pick the closest.')).toBeInTheDocument()
  })

  it('names the hidden inputs when given a name', () => {
    render(<Harness name="topic" />)
    for (const radio of screen.getAllByRole('radio')) expect(radio).toHaveAttribute('name', 'topic')
  })

  it('lays out two across from md by default and one across with columns={1}', () => {
    const { unmount } = render(<Harness />)
    const twoClass = grid().className
    unmount()
    render(<Harness columns={1} />)
    const oneClass = grid().className
    expect(twoClass).not.toBe(oneClass)
    expect(twoClass).toMatch(/md:grid-tc_repeat\(2/)
    expect(oneClass).not.toMatch(/md:/)
  })
})
