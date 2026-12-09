'use client'
import { type BaseSyntheticEvent, type FormEvent, useEffect, useRef, useState } from 'react'
import { errorMessage } from './form-fields'

/** A rejected send as `useFormSend` reports it; `id` is new for every rejection. */
export interface FormFailureState {
  message: string
  id: number
}

export interface UseFormSendOptions<V> {
  /**
   * react-hook-form's `handleSubmit` for the form. `V` is what its callback receives: the
   * resolver's output type, which can differ from the form's input type.
   */
  handleSubmit: (
    onValid: (values: V) => unknown,
  ) => (event?: BaseSyntheticEvent) => Promise<unknown>
  /** The host's send; a rejection becomes `failure`. */
  onSubmit: (values: V) => void | Promise<void>
  /**
   * Called once `onSubmit` resolved, unless the form has gone by then, with the values
   * `handleSubmit` produced: not what `onSubmit` was called with, if a caller wraps it.
   */
  onSent?: (values: V) => void
  /** Shown when a rejection has no message of its own (not an `Error` with one, not a string). */
  failed: string
}

/**
 * The send of a public form: validation through `handleSubmit`, then the host's `onSubmit`. A
 * rejection becomes `failure` (each with a new `id`, so a `FormFailure` keyed by it takes focus
 * again even when the message repeats); a resolution calls `onSent`. A submit that arrives while
 * one is running does nothing, and a send that settles after the form has gone touches nothing.
 * Pass `submit` as the form's `onSubmit`.
 *
 * Short forms and dialogs use `useFormSubmit`, which keeps only a message and has no `onSent`.
 */
export function useFormSend<V>({ handleSubmit, onSubmit, onSent, failed }: UseFormSendOptions<V>) {
  const [failure, setFailure] = useState<FormFailureState | null>(null)
  const failures = useRef(0)
  // A send that settles after the form has gone (unmounted, or replaced) must not touch it.
  const mounted = useRef(false)
  const busy = useRef(false)

  useEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
    }
  }, [])

  async function send(values: V) {
    setFailure(null)
    try {
      await onSubmit(values)
    } catch (cause) {
      if (!mounted.current) return
      failures.current += 1
      setFailure({ message: errorMessage(cause, failed), id: failures.current })
      return
    }
    if (mounted.current) onSent?.(values)
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    // While a submit runs (its validation and the host's `onSubmit`), another one does nothing. The
    // loading button already stops a click and Enter in a field; this covers a script's submit.
    if (busy.current) {
      event.preventDefault()
      return
    }
    busy.current = true
    void handleSubmit(send)(event).finally(() => {
      busy.current = false
    })
  }

  return { submit, failure }
}
