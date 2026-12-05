'use client'
import { useHydrated } from '@/lib/use-hydrated'

// Throws in the browser so the preview's `app/error.tsx` boundary (the 500 status page) shows. The
// build renders nothing, so the route is static; once hydrated the page throws, and "Try again"
// renders it again, which throws again.
export default function ThrowRoute() {
  if (useHydrated()) throw new Error('Preview: intentional render error')
  return null
}
