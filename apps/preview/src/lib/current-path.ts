'use client'
import { usePathname } from 'next/navigation'

/**
 * A pathname without its trailing slash, except for `/` itself. The export's `trailingSlash: true`
 * makes `usePathname()` return `/components/buttons/`, while the links it is compared to have none.
 */
export function withoutTrailingSlash(pathname: string): string {
  return pathname.length > 1 && pathname.endsWith('/') ? pathname.slice(0, -1) : pathname
}

/** The current page's path, the same in both builds: `/components/buttons`, never with a slash. */
export function useCurrentPath(): string {
  return withoutTrailingSlash(usePathname())
}
