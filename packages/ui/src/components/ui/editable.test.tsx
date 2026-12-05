import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import * as Editable from './editable'

describe('Editable', () => {
  it('turns the preview into a textbox when it is clicked', async () => {
    const user = userEvent.setup()
    render(
      <Editable.Root defaultValue="Ada">
        <Editable.Label>Name</Editable.Label>
        <Editable.Area>
          <Editable.Input />
          <Editable.Preview />
        </Editable.Area>
      </Editable.Root>,
    )
    expect(screen.getByText('Ada')).toBeVisible()
    await user.click(screen.getByText('Ada'))
    await waitFor(() => expect(screen.getByRole('textbox')).toBeVisible())
  })
})
