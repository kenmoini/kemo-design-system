import { css } from '../../../styled-system/css'
import { styled } from '../../../styled-system/jsx'

export interface TimelineItem {
  label: string
  text: string
}

export interface TimelineProps {
  items: TimelineItem[]
}

// The rule is the list's `::before`, a dot is each item's `::before`; both are decorative. The dot is
// 14px (a 10px dot in a 2px ring of the page colour); the rule runs through its centre, 7px in.
const list = css({
  listStyle: 'none',
  m: '0',
  p: '0',
  position: 'relative',
  display: 'grid',
  gridAutoFlow: { base: 'row', md: 'column' },
  gridAutoColumns: { md: '1fr' },
  paddingInlineStart: { base: '6', md: '0' },
  _before: {
    content: '""',
    position: 'absolute',
    pointerEvents: 'none',
    // A step stronger than a card's border: the rule carries the dots.
    bg: 'gray.6',
    insetInlineStart: { base: '1.5', md: '0' },
    insetInlineEnd: { base: 'auto', md: '0' },
    top: { base: '2.5', md: '1.5' },
    bottom: { base: '2', md: 'auto' },
    w: { base: '1px', md: 'auto' },
    h: { base: 'auto', md: '1px' },
  },
})

// Single-value paddings: a two-value spacing string ('5 0') is not read as two tokens.
const entry = css({
  position: 'relative',
  pt: { base: '0', md: '5' },
  pb: { base: '4', md: '0' },
  pe: { base: '0', md: '4' },
  _before: {
    content: '""',
    position: 'absolute',
    w: '3.5',
    h: '3.5',
    borderRadius: 'full',
    bg: 'fg.default',
    borderWidth: '2px',
    borderColor: 'canvas',
    top: { base: '1', md: '0' },
    insetInlineStart: { base: '-6', md: '0' },
  },
})

/** Milestones on a rule with a dot each: horizontal from `md`, vertical on the start side below. */
export function Timeline({ items }: TimelineProps) {
  if (items.length === 0) return null
  return (
    <ol role="list" className={list}>
      {items.map((item, index) => (
        <li key={`${index}-${item.label}`} className={entry}>
          <styled.b display="block" textStyle="md" fontWeight="semibold">
            {item.label}
          </styled.b>
          <styled.span display="block" textStyle="sm" color="fg.muted">
            {item.text}
          </styled.span>
        </li>
      ))}
    </ol>
  )
}
