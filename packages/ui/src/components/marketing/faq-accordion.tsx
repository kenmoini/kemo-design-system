import type { ReactNode } from 'react'
import { css } from '../../../styled-system/css'
import { styled } from '../../../styled-system/jsx'
import * as Accordion from '../ui/accordion'

// A rule above the first question as well as under each, and the questions at medium weight: the
// synced recipe draws only the rules under them, and its semibold competes with the heading above.
const list = css({ borderTopWidth: '1px' })
const question = css({ fontWeight: 'medium' })

export interface FaqItem {
  question: string
  answer: ReactNode
}

export interface FaqAccordionProps {
  items: FaqItem[]
  /** The index of the question open at first: `0` by default, `null` for none. */
  defaultOpen?: number | null
}

/**
 * Questions that open one at a time, the open one closable. Each question is a button inside an
 * `h3` (the page's section heading above is an `h2`); the component has no heading of its own.
 */
export function FaqAccordion({ items, defaultOpen = 0 }: FaqAccordionProps) {
  if (items.length === 0) return null
  const open = defaultOpen !== null && defaultOpen >= 0 && defaultOpen < items.length
  return (
    <Accordion.Root collapsible defaultValue={open ? [String(defaultOpen)] : []} className={list}>
      {items.map((item, index) => (
        <Accordion.Item key={`${index}-${item.question}`} value={String(index)}>
          <styled.h3 m="0" fontSize="inherit" fontWeight="inherit">
            <Accordion.ItemTrigger className={question}>
              {item.question}
              <Accordion.ItemIndicator />
            </Accordion.ItemTrigger>
          </styled.h3>
          <Accordion.ItemContent>
            <Accordion.ItemBody>{item.answer}</Accordion.ItemBody>
          </Accordion.ItemContent>
        </Accordion.Item>
      ))}
    </Accordion.Root>
  )
}
