'use client'
import { CheckIcon } from 'lucide-react'
import { type ReactNode, useEffect, useRef } from 'react'
import { css } from '../../../styled-system/css'
import { Box, Stack, styled } from '../../../styled-system/jsx'
import { Heading } from '../ui'

const tick = css({
  display: 'grid',
  placeItems: 'center',
  boxSize: '10',
  borderRadius: 'full',
  bg: 'green.subtle.bg',
  color: 'green.subtle.fg',
  mb: '4',
  _icon: { boxSize: '5' },
})

const summaryRow = css({
  display: 'grid',
  gridTemplateColumns: '7rem minmax(0, 1fr)',
  columnGap: '3',
  py: '2.5',
  borderBottomWidth: '1px',
  borderColor: 'border',
  textStyle: 'sm',
})

export interface FormConfirmationProps {
  /** The heading; it takes focus on mount. */
  title: string
  /** The status sentences (a `Text` each); the region announces them, not the title. */
  children?: ReactNode
  /** What was sent, as terms and values; nothing is drawn without rows. */
  summary?: { label: string; value: ReactNode }[]
  /** Under the summary, such as a "Send another" button. */
  action?: ReactNode
  /** The title's heading level (the text style is the same at each); default 2. */
  headingLevel?: 2 | 3 | 4
}

/**
 * What replaces a public form once its send resolved: a tick, the title (focused, since the form and
 * the button that had focus are gone), the status sentences, a summary of what was sent and an
 * action. A summary value keeps its line breaks and wraps even an unbroken string.
 */
export function FormConfirmation({
  title,
  children,
  summary,
  action,
  headingLevel = 2,
}: FormConfirmationProps) {
  const headingRef = useRef<HTMLHeadingElement>(null)
  // The form, and the button that had focus, are gone: move focus to the heading.
  useEffect(() => {
    headingRef.current?.focus()
  }, [])

  return (
    <Box py="2">
      <div className={tick} aria-hidden="true">
        <CheckIcon />
      </div>
      {/* Focusable only from script, so no ring: it is not a control. */}
      <Heading
        ref={headingRef}
        as={`h${headingLevel}`}
        tabIndex={-1}
        outline="none"
        textStyle="xl"
        letterSpacing="tight"
      >
        {title}
      </Heading>
      {/* The status is the sentences; the heading is announced by taking focus. */}
      <Stack role="status" gap="1" mt="2" color="fg.muted">
        {children}
      </Stack>
      {summary && summary.length > 0 ? (
        <styled.dl my="5" borderTopWidth="1px" borderColor="border">
          {summary.map((row, index) => (
            // Two rows may share a label, so the position is part of the key.
            <div key={`${index}-${row.label}`} className={summaryRow}>
              <styled.dt color="fg.muted">{row.label}</styled.dt>
              <styled.dd m="0" whiteSpace="pre-wrap" overflowWrap="anywhere">
                {row.value}
              </styled.dd>
            </div>
          ))}
        </styled.dl>
      ) : null}
      {/* Without a summary there is no rule's margin above the action, so it brings its own. */}
      {summary && summary.length > 0 ? action : action ? <Box mt="5">{action}</Box> : null}
    </Box>
  )
}
