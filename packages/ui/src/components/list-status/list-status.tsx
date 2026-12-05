import { styled } from '../../../styled-system/jsx'
import { formatCount } from '../../lib/format-count'

export interface ListStatusProps {
  /** Null announces nothing (a page with no list to count until a search runs). */
  count: number | null
  /** The plural noun, such as `jobs`. */
  noun: string
  /** The noun for a count of one; defaults to `noun` without its last letter. */
  singular?: string
  /** The text for a count of zero; defaults to `No ${noun} yet`. */
  empty?: string
}

/**
 * A visually hidden live region that announces how many rows a list shows. Pages render it once,
 * unconditionally, so it stays mounted and its text changes between the list and a search.
 */
export function ListStatus({ count, noun, singular, empty }: ListStatusProps) {
  let text: string
  if (count === null) text = ''
  else if (count === 0) text = empty ?? `No ${noun} yet`
  else text = `${formatCount(count)} ${count === 1 ? (singular ?? noun.slice(0, -1)) : noun}`
  return (
    <styled.p srOnly role="status" aria-live="polite">
      {text}
    </styled.p>
  )
}
