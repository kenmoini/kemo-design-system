import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { InputAddon } from './input-addon'

describe('InputAddon', () => {
  it('renders its text', () => {
    render(<InputAddon>https://</InputAddon>)
    expect(screen.getByText('https://')).toBeVisible()
  })
})
