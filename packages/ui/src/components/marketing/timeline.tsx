import { css } from '../../../styled-system/css'
import { styled } from '../../../styled-system/jsx'

export interface TimelineItem {
  label: string
  text: string
}

export interface TimelineProps {
  items: TimelineItem[]
}

// The rule is the list's `::before`, a dot is each item's `::before`; both are decorative.
const list = css({
  listStyle: 'none',
  m: '0',
  p: '0',
  position: 'relative',
  display: 'grid',
  gridAutoFlow: { base: 'row', md: 'column' },
  gridAutoColumns: { md: '1fr' },
  paddingInlineStart: { base: '5', md: '0' },
  _before: {
    content: '""',
    position: 'absolute',
    pointerEvents: 'none',
    bg: 'border',
    insetInlineStart: { base: '1', md: '0' },
    insetInlineEnd: { base: 'auto', md: '0' },
    top: '1',
    bottom: { base: '2', md: 'auto' },
    w: { base: '1px', md: 'auto' },
    h: { base: 'auto', md: '1px' },
  },
})

const entry = css({
  position: 'relative',
  paddingBlock: { base: '0 3', md: '5 0' },
  paddingInlineEnd: { base: '0', md: '3' },
  _before: {
    content: '""',
    position: 'absolute',
    w: '2.5',
    h: '2.5',
    borderRadius: 'full',
    bg: 'fg.default',
    borderWidth: '2px',
    borderColor: 'canvas',
    top: { base: '0.5', md: '0' },
    insetInlineStart: { base: '-5', md: '0' },
  },
})

/** Milestones on a rule with a dot each: horizontal from `md`, vertical on the start side below. */
export function Timeline({ items }: TimelineProps) {
  if (items.length === 0) return null
  return (
    <ol role="list" className={list}>
      {items.map((item, index) => (
        <li key={`${index}-${item.label}`} className={entry}>
          <styled.b display="block" textStyle="sm" fontWeight="semibold">
            {item.label}
          </styled.b>
          <styled.span display="block" textStyle="xs" color="fg.muted">
            {item.text}
          </styled.span>
        </li>
      ))}
    </ol>
  )
}
