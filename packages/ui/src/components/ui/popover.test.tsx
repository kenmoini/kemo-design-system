import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it } from 'vitest'
import { stubLayout } from '../../test/layout'
import { Button } from './button'
import * as Popover from './popover'

beforeEach(() => {
  stubLayout()
})

describe('Popover', () => {
  it('opens a dialog named by its title from the trigger', async () => {
    const user = userEvent.setup()
    render(
      <Popover.Root>
        <Popover.Trigger asChild>
          <Button>Open</Button>
        </Popover.Trigger>
        <Popover.Positioner>
          <Popover.Content>
            <Popover.Title>Dimensions</Popover.Title>
            <Popover.Description>Set the size.</Popover.Description>
          </Popover.Content>
        </Popover.Positioner>
      </Popover.Root>,
    )
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Open' }))
    expect(await screen.findByRole('dialog', { name: 'Dimensions' })).toBeVisible()
    await waitFor(() => expect(screen.getByText('Set the size.')).toBeVisible())
  })
})
