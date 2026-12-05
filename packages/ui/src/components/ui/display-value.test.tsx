import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { DisplayValue } from './display-value'

describe('DisplayValue', () => {
  it('renders the value as text', () => {
    render(<DisplayValue value="Ada" />)
    expect(screen.getByText('Ada')).toBeInTheDocument()
  })
  it('formats the value when a formatter is given', () => {
    render(<DisplayValue value={3} formatValue={(n) => `${n} items`} />)
    expect(screen.getByText('3 items')).toBeInTheDocument()
  })
  it('falls back to a dash with hidden text when the value is empty', () => {
    const { container } = render(<DisplayValue value="" />)
    expect(screen.getByText('No value available')).toBeInTheDocument()
    expect(container.querySelector('[aria-hidden]')).toHaveTextContent('—')
  })
  it('falls back for null', () => {
    render(<DisplayValue value={null} />)
    expect(screen.getByText('No value available')).toBeInTheDocument()
  })
})
