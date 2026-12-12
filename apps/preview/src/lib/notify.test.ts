import { beforeEach, describe, expect, it, vi } from 'vitest'
import { notify, notifyTask } from './notify'

const { toaster } = vi.hoisted(() => ({
  toaster: { create: vi.fn(() => 'toast-1'), update: vi.fn() },
}))
vi.mock('@kenmoini/ui', () => ({ toaster }))

const text = { loading: 'Saving', success: 'Saved', error: 'Failed' }

beforeEach(() => {
  vi.clearAllMocks()
})

describe('notify', () => {
  it('creates a closable five-second toast and defaults the type to info', () => {
    notify({ title: 'Hello', description: 'World' })
    expect(toaster.create).toHaveBeenCalledWith({
      title: 'Hello',
      description: 'World',
      type: 'info',
      closable: true,
      duration: 5000,
    })
  })

  it('passes an explicit type through', () => {
    notify({ title: 'Oops', type: 'error' })
    expect(toaster.create).toHaveBeenCalledWith(expect.objectContaining({ type: 'error' }))
  })
})

describe('notifyTask', () => {
  it('replaces the loading toast with a success toast and returns the value', async () => {
    await expect(notifyTask(Promise.resolve(42), text)).resolves.toBe(42)
    expect(toaster.create).toHaveBeenCalledTimes(1)
    expect(toaster.create).toHaveBeenCalledWith(
      expect.objectContaining({ title: 'Saving', type: 'loading' }),
    )
    expect(toaster.update).toHaveBeenCalledTimes(1)
    expect(toaster.update).toHaveBeenCalledWith('toast-1', {
      title: 'Saved',
      type: 'success',
      closable: true,
      duration: 5000,
    })
  })

  it('replaces the loading toast with an error toast and rethrows', async () => {
    const failure = new Error('nope')
    await expect(notifyTask(Promise.reject(failure), text)).rejects.toBe(failure)
    expect(toaster.update).toHaveBeenCalledTimes(1)
    expect(toaster.update).toHaveBeenCalledWith('toast-1', {
      title: 'Failed',
      type: 'error',
      closable: true,
      duration: 5000,
    })
  })

  it('rejects with a toaster error after the work succeeded, and shows no error toast', async () => {
    const broken = new Error('toaster broke')
    toaster.update.mockImplementationOnce(() => {
      throw broken
    })
    await expect(notifyTask(Promise.resolve(42), text)).rejects.toBe(broken)
    expect(toaster.update).toHaveBeenCalledTimes(1)
    expect(toaster.update).not.toHaveBeenCalledWith(
      'toast-1',
      expect.objectContaining({ type: 'error' }),
    )
  })

  it('shows the result as a new toast when the loading toast was closed meanwhile', async () => {
    let finish: (value: number) => void = () => {}
    const work = new Promise<number>((resolve) => {
      finish = resolve
    })
    const task = notifyTask(work, text)
    const [loading] = toaster.create.mock.calls[0] as unknown as [
      { onStatusChange?: (details: { status: string }) => void },
    ]
    // Escape closes any toast, the loading one too.
    loading.onStatusChange?.({ status: 'dismissing' })
    finish(42)

    await expect(task).resolves.toBe(42)
    expect(toaster.update).not.toHaveBeenCalled()
    expect(toaster.create).toHaveBeenCalledTimes(2)
    expect(toaster.create).toHaveBeenLastCalledWith({
      title: 'Saved',
      type: 'success',
      closable: true,
      duration: 5000,
    })
  })
})
