'use client'
import { CircleAlertIcon } from 'lucide-react'
import { useEffect, useId, useRef } from 'react'
import { css } from '../../../styled-system/css'
import { Alert, Icon } from '../ui'

// Focusable from script only, so no ring; kept clear of the sticky bar when scrolled to.
const failureBox = css({ scrollMarginTop: '4', outline: 'none' })

export interface FormFailureProps {
  message: string
}

/**
 * The failure at the top of a form: Park's alert, bordered in the error palette. On mount it scrolls
 * into view and takes focus, since on a phone the top of the form is off screen when Send is
 * pressed. Focus is the announcement, so it is not a `role="alert"` (that would read the message a
 * second time). It is a group named by its message, so focus reads the message once in every screen
 * reader, whereas an unnamed focused `div` is read inconsistently. Key it by the failure's `id`
 * (`useFormSend`) so each rejection is a new node and takes focus again.
 */
export function FormFailure({ message }: FormFailureProps) {
  const ref = useRef<HTMLDivElement>(null)
  const textId = useId()
  useEffect(() => {
    // jsdom (and very old browsers) have no `scrollIntoView`.
    ref.current?.scrollIntoView?.({ block: 'nearest' })
    ref.current?.focus({ preventScroll: true })
  }, [])
  return (
    <Alert.Root
      ref={ref}
      status="error"
      variant="surface"
      role="group"
      aria-labelledby={textId}
      tabIndex={-1}
      className={failureBox}
    >
      {/* Park's indicator draws the info glyph whatever the status, so this draws its own. */}
      <Icon aria-hidden="true">
        <CircleAlertIcon />
      </Icon>
      <Alert.Content>
        <Alert.Description id={textId}>{message}</Alert.Description>
      </Alert.Content>
    </Alert.Root>
  )
}
