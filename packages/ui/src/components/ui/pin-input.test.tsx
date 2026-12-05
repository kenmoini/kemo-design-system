import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import * as PinInput from './pin-input'

describe('PinInput', () => {
  it('renders one textbox per input', () => {
    render(
      <PinInput.Root>
        <PinInput.Label>Code</PinInput.Label>
        <PinInput.Control>
          {[0, 1, 2, 3, 4, 5].map((index) => (
            <PinInput.Input key={index} index={index} />
          ))}
        </PinInput.Control>
        <PinInput.HiddenInput />
      </PinInput.Root>,
    )
    expect(screen.getAllByRole('textbox')).toHaveLength(6)
  })
})
