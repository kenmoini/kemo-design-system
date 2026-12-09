'use client'
import { useEffect } from 'react'

/** An address without its fragment. */
const withoutHash = (url: string) => url.split('#', 1)[0]

/**
 * Hands Next's router the history entry that a jump within the page makes, so Back and Forward
 * work across it. Mounted once, in the root layout.
 *
 * A plain `<a href="#…">` (the hero's "See 8 open roles", a role's "Apply for this role", About's
 * "Read our story", the skip link) is the browser's own jump: it adds a history entry whose state
 * is `null`. Next's router does nothing on a Back or Forward onto an entry without its state, so
 * Back from the next page would change the address and leave that page on screen. On `hashchange`
 * this passes the entry to `history.replaceState`, which Next patches: the call keeps the address
 * and Next writes its own state onto the entry, as it does for the careers filters' calls. An entry
 * that already has a state (Next's) is left alone, and so is a change of more than the fragment;
 * the jump's scrolling and focus stay the browser's.
 */
export function InPageLinkHistory() {
  useEffect(() => {
    const adopt = (event: HashChangeEvent) => {
      if (window.history.state !== null) return
      if (withoutHash(event.oldURL) !== withoutHash(event.newURL)) return
      window.history.replaceState(window.history.state, '', window.location.href)
    }
    window.addEventListener('hashchange', adopt)
    return () => window.removeEventListener('hashchange', adopt)
  }, [])
  return null
}
