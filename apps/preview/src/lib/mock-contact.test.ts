import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { mockContactSubmit } from './mock-contact'

const FAILED =
  'We could not send your message. Nothing was lost: try again, or write to sales@kemo.example.'

/** Where a send stands: still pending, or settled one way or the other. */
function track(send: Promise<void>) {
  const state: { status: 'pending' | 'resolved' | 'rejected'; error?: unknown } = {
    status: 'pending',
  }
  send.then(
    () => {
      state.status = 'resolved'
    },
    (error: unknown) => {
      state.status = 'rejected'
      state.error = error
    },
  )
  return state
}

describe('mockContactSubmit', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('resolves after 600 ms and not before', async () => {
    const send = track(
      mockContactSubmit({ name: 'Priya Raman', message: 'We run forty services.' }),
    )
    await vi.advanceTimersByTimeAsync(599)
    expect(send.status).toBe('pending')
    await vi.advanceTimersByTimeAsync(1)
    expect(send.status).toBe('resolved')
  })

  it('rejects with the sentence when the name contains "fail", after the same wait', async () => {
    const send = track(mockContactSubmit({ name: 'Priya Failsworth', message: 'Hello.' }))
    await vi.advanceTimersByTimeAsync(599)
    expect(send.status).toBe('pending')
    await vi.advanceTimersByTimeAsync(1)
    expect(send.status).toBe('rejected')
    expect(send.error).toBeInstanceOf(Error)
    expect((send.error as Error).message).toBe(FAILED)
  })

  it('rejects with the sentence when the message contains "FAIL"', async () => {
    const send = track(mockContactSubmit({ name: 'Priya Raman', message: 'Please FAIL this.' }))
    await vi.advanceTimersByTimeAsync(600)
    expect(send.status).toBe('rejected')
    expect((send.error as Error).message).toBe(FAILED)
  })
})
