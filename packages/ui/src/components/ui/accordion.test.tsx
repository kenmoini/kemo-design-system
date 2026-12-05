import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import * as Accordion from './accordion'

describe('Accordion', () => {
  it('toggles aria-expanded on each item trigger', async () => {
    const user = userEvent.setup()
    render(
      <Accordion.Root collapsible>
        <Accordion.Item value="a">
          <Accordion.ItemTrigger>First</Accordion.ItemTrigger>
          <Accordion.ItemContent>
            <Accordion.ItemBody>First body</Accordion.ItemBody>
          </Accordion.ItemContent>
        </Accordion.Item>
        <Accordion.Item value="b">
          <Accordion.ItemTrigger>Second</Accordion.ItemTrigger>
          <Accordion.ItemContent>
            <Accordion.ItemBody>Second body</Accordion.ItemBody>
          </Accordion.ItemContent>
        </Accordion.Item>
      </Accordion.Root>,
    )
    const first = screen.getByRole('button', { name: 'First' })
    const second = screen.getByRole('button', { name: 'Second' })
    expect(first).toHaveAttribute('aria-expanded', 'false')
    expect(second).toHaveAttribute('aria-expanded', 'false')
    await user.click(first)
    await waitFor(() => expect(first).toHaveAttribute('aria-expanded', 'true'))
    expect(second).toHaveAttribute('aria-expanded', 'false')
  })
})
