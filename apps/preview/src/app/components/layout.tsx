import type { ReactNode } from 'react'

// Each reference page renders its own `ReferenceShell` (the single `main`), so the layout only
// passes the page through.
export default function ComponentsLayout({ children }: Readonly<{ children: ReactNode }>) {
  return children
}
