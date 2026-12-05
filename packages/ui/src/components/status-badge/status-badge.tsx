import { styled } from '../../../styled-system/jsx'
import { Badge } from '../ui'

/** The status next to a resource's name: the tone picks the badge colour, the label says it. */
export interface StatusBadgeProps {
  tone: 'good' | 'warning' | 'critical' | 'off'
  label: string
}

/** A subtle badge with a dot and the status word, so colour is never the only signal. */
export function StatusBadge({ tone, label }: StatusBadgeProps) {
  return (
    <Badge
      variant="subtle"
      // Literal values, so Panda records each palette (a lookup table hides them).
      colorPalette={
        tone === 'good'
          ? 'green'
          : tone === 'warning'
            ? 'amber'
            : tone === 'critical'
              ? 'red'
              : 'gray'
      }
      whiteSpace="nowrap"
    >
      <styled.span aria-hidden="true" w="1.5" h="1.5" borderRadius="full" bg="currentColor" />
      {label}
    </Badge>
  )
}
