import { act, render, renderHook, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { stubLayout } from '../../test/layout'
import { useDialogView } from './use-dialog-view'
import { useReturnFocus } from './use-return-focus'
import { ViewConfirmDialog } from './view-confirm-dialog'

beforeEach(() => {
  stubLayout()
})

describe('useDialogView', () => {
  it('opens with the view and bumps the key on each show', () => {
    const { result } = renderHook(() => useDialogView<string>())
    expect(result.current).toMatchObject({ open: false, view: null, key: 0 })
    act(() => result.current.show('a'))
    expect(result.current).toMatchObject({ open: true, view: 'a', key: 1 })
    act(() => result.current.show('b'))
    expect(result.current).toMatchObject({ open: true, view: 'b', key: 2 })
  })

  it('closes but keeps the view', () => {
    const { result } = renderHook(() => useDialogView<string>())
    act(() => result.current.show('a'))
    act(() => result.current.close())
    expect(result.current).toMatchObject({ open: false, view: 'a' })
  })

  it('closeThis from an earlier render leaves a later dialog alone', () => {
    const { result } = renderHook(() => useDialogView<string>())
    act(() => result.current.show('a'))
    const stale = result.current.closeThis
    act(() => result.current.show('b'))
    act(() => stale())
    expect(result.current).toMatchObject({ open: true, view: 'b' })
    act(() => result.current.closeThis())
    expect(result.current).toMatchObject({ open: false, view: 'b' })
  })
})

describe('useReturnFocus', () => {
  it('returns what last had focus in the region, then the region once it is gone', async () => {
    let returnFocus: () => HTMLElement | null = () => null
    function Probe({ showButton }: { showButton: boolean }) {
      const result = useReturnFocus()
      returnFocus = result.returnFocus
      return (
        <div {...result.regionProps} role="region" aria-label="area">
          {showButton ? <button>Inside</button> : null}
        </div>
      )
    }
    const user = userEvent.setup()
    const { rerender } = render(<Probe showButton />)
    await user.click(screen.getByRole('button', { name: 'Inside' }))
    expect(returnFocus()).toBe(screen.getByRole('button', { name: 'Inside' }))
    rerender(<Probe showButton={false} />)
    expect(returnFocus()).toBe(screen.getByRole('region', { name: 'area' }))
  })
})

describe('ViewConfirmDialog', () => {
  const confirmation = {
    title: 'Delete it?',
    description: "This can't be undone.",
    confirmLabel: 'Delete',
    tone: 'danger' as const,
    onConfirm: vi.fn(),
  }

  it('renders the alert dialog with its title and confirm label', async () => {
    render(<ViewConfirmDialog open confirmation={confirmation} onClose={() => {}} />)
    await screen.findByRole('alertdialog', { name: 'Delete it?' })
    expect(screen.getByRole('button', { name: 'Delete' })).toBeInTheDocument()
  })

  it('confirms, then closes', async () => {
    const onConfirm = vi.fn()
    const onClose = vi.fn()
    const user = userEvent.setup()
    render(
      <ViewConfirmDialog open confirmation={{ ...confirmation, onConfirm }} onClose={onClose} />,
    )
    await user.click(await screen.findByRole('button', { name: 'Delete' }))
    expect(onConfirm).toHaveBeenCalledOnce()
    expect(onClose).toHaveBeenCalledOnce()
  })

  it('renders no dialog without a confirmation', () => {
    render(<ViewConfirmDialog open confirmation={null} onClose={() => {}} />)
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
  })
})
