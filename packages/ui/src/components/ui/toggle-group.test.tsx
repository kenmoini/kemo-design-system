import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import * as ToggleGroup from './toggle-group'

describe('ToggleGroup', () => {
  it('renders items as buttons with a pressed state', () => {
    render(
      <ToggleGroup.Root multiple defaultValue={['bold']}>
        <ToggleGroup.Item value="bold">Bold</ToggleGroup.Item>
        <ToggleGroup.Item value="italic">Italic</ToggleGroup.Item>
      </ToggleGroup.Root>,
    )
    expect(screen.getByRole('button', { name: 'Bold' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('button', { name: 'Italic' })).toHaveAttribute('aria-pressed', 'false')
  })
})
