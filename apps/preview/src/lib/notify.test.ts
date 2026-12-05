import { beforeEach, describe, expect, it, vi } from 'vitest'
import { notify, notifyTask } from './notify'

const { toaster } = vi.hoisted(() => ({
  toaster: { create: vi.fn(() => 'toast-1'), update: vi.fn() },
}))
vi.mock('@kemo/ui', () => ({ toaster }))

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
    expect(toaster.create).toHaveBeenCalledWith({ title: 'Saving', type: 'loading' })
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
})
