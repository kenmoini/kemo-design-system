import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useForm } from 'react-hook-form'
import { describe, expect, it, vi } from 'vitest'
import { useFormSend } from './use-form-send'

interface Values {
  name: string
}

/** A form with one field whose send is the hook's; `failure` and `sent` are shown as text. */
function SendForm({
  onSubmit,
  onSent,
}: {
  onSubmit: (values: Values) => void | Promise<void>
  onSent?: (values: Values) => void
}) {
  const { register, handleSubmit } = useForm<Values>({ defaultValues: { name: 'Priya' } })
  const { submit, failure } = useFormSend<Values>({
    handleSubmit,
    onSubmit,
    onSent,
    failed: 'Fallback sentence.',
  })
  return (
    <form aria-label="Send" onSubmit={submit}>
      <input aria-label="Name" {...register('name')} />
      <button type="submit">Send</button>
      {failure ? (
        <p data-testid="failure" data-id={failure.id}>
          {failure.message}
        </p>
      ) : null}
    </form>
  )
}

function deferred() {
  let resolve!: () => void
  let reject!: (cause?: unknown) => void
  const promise = new Promise<void>((res, rej) => {
    resolve = res
    reject = rej
  })
  return { promise, resolve, reject }
}

const failureText = () => screen.queryByTestId('failure')

describe('useFormSend', () => {
  it('calls onSubmit once with the values while a send is pending, whatever submits again', async () => {
    const send = deferred()
    const onSubmit = vi.fn(() => send.promise)
    const user = userEvent.setup()
    render(<SendForm onSubmit={onSubmit} />)
    await user.click(screen.getByRole('button', { name: 'Send' }))
    await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1))
    expect(onSubmit).toHaveBeenCalledWith({ name: 'Priya' })

    await user.click(screen.getByRole('button', { name: 'Send' }))
    await user.type(screen.getByRole('textbox', { name: 'Name' }), '{Enter}')
    fireEvent.submit(screen.getByRole('form', { name: 'Send' }))
    await act(async () => {})
    expect(onSubmit).toHaveBeenCalledTimes(1)

    send.resolve()
    await act(async () => {})
    // Settled: the next submit goes through.
    await user.click(screen.getByRole('button', { name: 'Send' }))
    await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(2))
  })

  it('calls onSubmit once for two submits fired before the first one has validated', async () => {
    const onSubmit = vi.fn(() => Promise.resolve())
    render(<SendForm onSubmit={onSubmit} />)
    const form = screen.getByRole('form', { name: 'Send' })
    // Both land in the same tick: validation is async, so the host has not been called yet and the
    // guard must already be held.
    fireEvent.submit(form)
    fireEvent.submit(form)
    await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1))
    await act(async () => {})
    expect(onSubmit).toHaveBeenCalledTimes(1)
  })

  it.each([
    ['an Error', new Error('Down for now.'), 'Down for now.'],
    ['a string', 'Offline until Monday.', 'Offline until Monday.'],
    ['nothing', undefined, 'Fallback sentence.'],
    ['an empty Error', new Error(''), 'Fallback sentence.'],
  ])('a rejection with %s sets failure.message', async (_, cause, message) => {
    const user = userEvent.setup()
    render(<SendForm onSubmit={() => Promise.reject(cause)} />)
    await user.click(screen.getByRole('button', { name: 'Send' }))
    expect(await screen.findByTestId('failure')).toHaveTextContent(message)
  })

  it('gives each rejection a new id, and a new send clears the failure', async () => {
    const send = deferred()
    const onSubmit = vi
      .fn<(values: Values) => Promise<void>>()
      .mockRejectedValueOnce(new Error('Same'))
      .mockRejectedValueOnce(new Error('Same'))
      .mockReturnValueOnce(send.promise)
    const user = userEvent.setup()
    render(<SendForm onSubmit={onSubmit} />)
    await user.click(screen.getByRole('button', { name: 'Send' }))
    const first = (await screen.findByTestId('failure')).dataset.id
    await user.click(screen.getByRole('button', { name: 'Send' }))
    await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(2))
    await waitFor(() => expect(failureText()?.dataset.id).not.toBe(first))
    expect(failureText()?.dataset.id).toBe('2')

    await user.click(screen.getByRole('button', { name: 'Send' }))
    await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(3))
    await waitFor(() => expect(failureText()).not.toBeInTheDocument())
  })

  it('calls onSent with the values after a resolution, and not after a rejection', async () => {
    const onSent = vi.fn()
    const onSubmit = vi
      .fn<(values: Values) => Promise<void>>()
      .mockRejectedValueOnce(new Error('No'))
      .mockResolvedValueOnce(undefined)
    const user = userEvent.setup()
    render(<SendForm onSubmit={onSubmit} onSent={onSent} />)
    await user.click(screen.getByRole('button', { name: 'Send' }))
    await screen.findByTestId('failure')
    expect(onSent).not.toHaveBeenCalled()

    await user.click(screen.getByRole('button', { name: 'Send' }))
    await waitFor(() => expect(onSent).toHaveBeenCalledTimes(1))
    expect(onSent).toHaveBeenCalledWith({ name: 'Priya' })
  })

  it.each([
    ['resolves', (send: ReturnType<typeof deferred>) => send.resolve()],
    ['rejects', (send: ReturnType<typeof deferred>) => send.reject(new Error('Too late'))],
  ])(
    // What this proves: `onSent` is not called and no console error is logged (the shared setup
    // fails the test on one). A state update on an unmounted tree is silent in React 19, so the
    // `mounted` guard on `setFailure` cannot be observed here.
    'a send that %s after unmount calls no onSent and logs nothing',
    async (_, settle) => {
      const send = deferred()
      const onSubmit = vi.fn(() => send.promise)
      const onSent = vi.fn()
      const user = userEvent.setup()
      const { unmount } = render(<SendForm onSubmit={onSubmit} onSent={onSent} />)
      await user.click(screen.getByRole('button', { name: 'Send' }))
      await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1))
      unmount()
      settle(send)
      await act(async () => {
        await new Promise((done) => setTimeout(done, 0))
      })
      expect(onSent).not.toHaveBeenCalled()
    },
  )
})
