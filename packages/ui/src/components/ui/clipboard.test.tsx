import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import * as Clipboard from './clipboard'

describe('Clipboard', () => {
  it('renders a trigger button named "Copy to clipboard"', () => {
    render(
      <Clipboard.Root value="npm i @kenmoini/ui">
        <Clipboard.Control>
          <Clipboard.Input />
          <Clipboard.Trigger>
            <Clipboard.CopyText />
          </Clipboard.Trigger>
        </Clipboard.Control>
      </Clipboard.Root>,
    )
    expect(screen.getByRole('button', { name: 'Copy to clipboard' })).toBeVisible()
  })
})
