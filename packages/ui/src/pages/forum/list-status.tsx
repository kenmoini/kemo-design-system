import { ListStatus as SharedListStatus } from '../../components/list-status/list-status'

export type ListNoun = 'topics' | 'discussions' | 'questions' | 'results'

export interface ListStatusProps {
  /** Null announces nothing (a page with no list to count until a search runs). */
  count: number | null
  noun: ListNoun
}

/** The shared live region with the forum's wording: an empty search reads "No results". */
export function ListStatus({ count, noun }: ListStatusProps) {
  return (
    <SharedListStatus
      count={count}
      noun={noun}
      empty={noun === 'results' ? 'No results' : undefined}
    />
  )
}
