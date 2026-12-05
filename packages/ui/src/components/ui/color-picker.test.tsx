import { parseColor } from '@ark-ui/react/color-picker'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it } from 'vitest'
import { stubLayout } from '../../test/layout'
import * as ColorPicker from './color-picker'

beforeEach(() => {
  stubLayout()
})

describe('ColorPicker', () => {
  it('has a trigger and a hex textbox holding its color', async () => {
    const user = userEvent.setup()
    render(
      <ColorPicker.Root defaultValue={parseColor('#7c3aed')}>
        <ColorPicker.Label>Accent</ColorPicker.Label>
        <ColorPicker.Control>
          <ColorPicker.Trigger>
            <ColorPicker.ValueSwatch />
          </ColorPicker.Trigger>
        </ColorPicker.Control>
        <ColorPicker.Positioner>
          <ColorPicker.Content>
            <ColorPicker.View format="rgba">
              <ColorPicker.ChannelInput channel="hex" aria-label="Hex" />
            </ColorPicker.View>
          </ColorPicker.Content>
        </ColorPicker.Positioner>
        <ColorPicker.HiddenInput />
      </ColorPicker.Root>,
    )
    const trigger = screen.getByRole('button', { name: 'Accent' })
    expect(trigger).toBeInTheDocument()
    await user.click(trigger)
    const hex = await screen.findByRole('textbox', { name: 'Hex' })
    expect((hex as HTMLInputElement).value.toLowerCase()).toBe('#7c3aed')
  })
})
