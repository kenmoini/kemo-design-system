'use client'
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'

export interface UseSearchQueryOptions {
  query?: string
  defaultQuery?: string
  onQueryChange?: (query: string) => void
}

const DELAY = 300
/** The most commits that wait for the host to catch up; an older one's echo is an outside change. */
const WAITING_MAX = 32

/**
 * The search query of a list page: the text in the field (`input`) and the committed `query`
 * that filters the list. Controlled exactly when `'query' in opts`. Then each commit waits until
 * the host catches up with it: a new `query` prop equal to a waiting commit is its echo, which
 * leaves the field as typed, however late it arrives, and forgets that commit and every one before
 * it. A new `query` equal to no waiting commit, nor to the trimmed field, is an outside change (a
 * link, a back navigation, an older echo after a newer one): it replaces the field's text, forgets
 * the waiting commits and drops a commit still to come. At most the last 32 commits wait.
 *
 * So a controlled host must pass back exactly the string `onQueryChange` gave it (already trimmed;
 * not lower-cased, shortened or rewritten in any way), and its echoes in the order the commits were
 * made. Otherwise an echo is not recognised as one: unless it equals the field's trimmed text it
 * reads as an outside change, and rewrites the field.
 */
export function useSearchQuery(opts: UseSearchQueryOptions) {
  const controlled = 'query' in opts
  const [input, setInputState] = useState(opts.query ?? opts.defaultQuery ?? '')
  const [inner, setInner] = useState(() => (opts.query ?? opts.defaultQuery ?? '').trim())
  // Controlled only: the last `query` prop seen; the commits the host has not caught up with yet,
  // oldest first (a value committed twice waits twice); and how many outside changes there have
  // been (a commit scheduled before the latest one is dropped).
  const [sync, setSync] = useState({ seen: opts.query, waiting: [] as string[], outside: 0 })
  if (controlled && opts.query !== sync.seen) {
    const query = opts.query ?? ''
    const echo = sync.waiting.indexOf(query.trim())
    if (echo >= 0) {
      setSync({ ...sync, seen: opts.query, waiting: sync.waiting.slice(echo + 1) })
    } else if (query.trim() === input.trim()) {
      setSync({ ...sync, seen: opts.query })
    } else {
      setSync({ seen: opts.query, waiting: [], outside: sync.outside + 1 })
      setInputState(query)
    }
  }

  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  // What the callbacks read. Written once a render is committed, never during one: a render React
  // discards must not be seen by a key typed meanwhile.
  const latest = useRef({ input, onQueryChange: opts.onQueryChange, outside: sync.outside })
  useLayoutEffect(() => {
    latest.current = { input, onQueryChange: opts.onQueryChange, outside: sync.outside }
  })

  const cancel = useCallback(() => {
    clearTimeout(timer.current)
    timer.current = undefined
  }, [])
  useEffect(() => cancel, [cancel])

  const commitValue = useCallback(
    (value: string) => {
      const next = value.trim()
      if (controlled) {
        setSync((s) => ({ ...s, waiting: [...s.waiting, next].slice(-WAITING_MAX) }))
      } else {
        setInner(next)
      }
      latest.current.onQueryChange?.(next)
    },
    [controlled],
  )

  const commit = useCallback(() => {
    cancel()
    commitValue(latest.current.input)
  }, [cancel, commitValue])

  const setInput = useCallback(
    (value: string) => {
      setInputState(value)
      latest.current.input = value
      cancel()
      const outside = latest.current.outside
      timer.current = setTimeout(() => {
        timer.current = undefined
        // An outside change replaced the text after this key: it is not committed.
        if (latest.current.outside !== outside) return
        commitValue(value)
      }, DELAY)
    },
    [cancel, commitValue],
  )

  const clear = useCallback(() => {
    cancel()
    setInputState('')
    latest.current.input = ''
    commitValue('')
  }, [cancel, commitValue])

  return { input, setInput, query: controlled ? (opts.query ?? '') : inner, commit, clear }
}
