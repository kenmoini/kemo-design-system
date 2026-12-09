'use client'
import { useCallback, useEffect, useRef, useState } from 'react'

export interface UseSearchQueryOptions {
  query?: string
  defaultQuery?: string
  onQueryChange?: (query: string) => void
}

const DELAY = 300

/**
 * The search query of a list page: the text in the field (`input`) and the committed `query`
 * that filters the list. Controlled exactly when `'query' in opts`. Then a new `query` prop that is
 * a value the hook committed since the last outside change, or the trimmed input, is an echo and
 * leaves the field as typed, however late it arrives; any other new `query` is an outside change
 * (a link, a back navigation): it replaces the field's text and drops a commit still waiting.
 */
export function useSearchQuery(opts: UseSearchQueryOptions) {
  const controlled = 'query' in opts
  const [input, setInputState] = useState(opts.query ?? opts.defaultQuery ?? '')
  const [inner, setInner] = useState(() => (opts.query ?? opts.defaultQuery ?? '').trim())
  // Controlled only: the last `query` prop seen, the values committed since the last outside
  // change (an echo of any of them is not an outside change), and how many outside changes there
  // have been (a commit scheduled before the latest one is dropped).
  const [sync, setSync] = useState({ seen: opts.query, committed: [] as string[], outside: 0 })
  if (controlled && opts.query !== sync.seen) {
    const query = opts.query ?? ''
    if (sync.committed.includes(query.trim()) || query.trim() === input.trim()) {
      setSync({ ...sync, seen: opts.query })
    } else {
      setSync({ seen: opts.query, committed: [], outside: sync.outside + 1 })
      setInputState(query)
    }
  }

  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const latest = useRef({ input, onQueryChange: opts.onQueryChange, outside: sync.outside })
  latest.current = { input, onQueryChange: opts.onQueryChange, outside: sync.outside }

  const cancel = useCallback(() => {
    clearTimeout(timer.current)
    timer.current = undefined
  }, [])
  useEffect(() => cancel, [cancel])

  const commitValue = useCallback(
    (value: string) => {
      const next = value.trim()
      if (controlled) {
        setSync((s) =>
          s.committed.includes(next) ? s : { ...s, committed: [...s.committed, next] },
        )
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
