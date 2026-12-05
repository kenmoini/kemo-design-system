import { act, render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { Toaster, toaster } from './toast'

afterEach(() => {
  act(() => toaster.remove())
})

describe('Toaster', () => {
  it('shows a created toast as a status with its title', async () => {
    render(<Toaster />)
    act(() => {
      toaster.create({ title: 'Saved', type: 'success' })
    })
    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('Saved'))
  })

  it('shows a description and a close button on a closable toast', async () => {
    render(<Toaster />)
    act(() => {
      toaster.create({ title: 'Deployed', description: 'Build 42 is live', closable: true })
    })
    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('Build 42 is live'))
    expect(screen.getByRole('button')).toBeInTheDocument()
  })
})
