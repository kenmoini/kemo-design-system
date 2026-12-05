import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import * as RadioCardGroup from './radio-card-group'

describe('RadioCardGroup', () => {
  it('renders each card as a radio, with the default one checked', () => {
    render(
      <RadioCardGroup.Root defaultValue="pro">
        <RadioCardGroup.Label>Plan</RadioCardGroup.Label>
        {['free', 'pro'].map((value) => (
          <RadioCardGroup.Item key={value} value={value}>
            <RadioCardGroup.ItemText>{value}</RadioCardGroup.ItemText>
            <RadioCardGroup.ItemControl />
            <RadioCardGroup.ItemHiddenInput />
          </RadioCardGroup.Item>
        ))}
      </RadioCardGroup.Root>,
    )
    expect(screen.getAllByRole('radio')).toHaveLength(2)
    expect(screen.getByRole('radio', { name: 'pro' })).toBeChecked()
    expect(screen.getByRole('radio', { name: 'free' })).not.toBeChecked()
  })
})
