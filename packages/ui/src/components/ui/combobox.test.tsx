import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createListCollection } from '@ark-ui/react/combobox'
import { beforeEach, describe, expect, it } from 'vitest'
import { stubLayout } from '../../test/layout'
import * as Combobox from './combobox'

beforeEach(() => {
  stubLayout()
})

const collection = createListCollection({
  items: [
    { label: 'Apple', value: 'apple' },
    { label: 'Banana', value: 'banana' },
  ],
})

describe('Combobox', () => {
  it('exposes a combobox and lists its options from the trigger', async () => {
    const user = userEvent.setup()
    render(
      <Combobox.Root collection={collection}>
        <Combobox.Label>Fruit</Combobox.Label>
        <Combobox.Control>
          <Combobox.Input placeholder="Pick one" />
          <Combobox.IndicatorGroup>
            <Combobox.Trigger aria-label="Open list" />
          </Combobox.IndicatorGroup>
        </Combobox.Control>
        <Combobox.Positioner>
          <Combobox.Content>
            <Combobox.List>
              {collection.items.map((item) => (
                <Combobox.Item key={item.value} item={item}>
                  <Combobox.ItemText>{item.label}</Combobox.ItemText>
                  <Combobox.ItemIndicator />
                </Combobox.Item>
              ))}
            </Combobox.List>
          </Combobox.Content>
        </Combobox.Positioner>
      </Combobox.Root>,
    )
    expect(screen.getByRole('combobox')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Open list' }))
    expect(await screen.findByRole('option', { name: 'Apple' })).toBeInTheDocument()
    expect(screen.getByRole('option', { name: 'Banana' })).toBeInTheDocument()
    await user.click(screen.getByRole('option', { name: 'Banana' }))
    await waitFor(() => expect(screen.getByRole('combobox')).toHaveValue('Banana'))
  })
})
