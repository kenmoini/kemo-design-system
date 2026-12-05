import type { ReactNode } from 'react'

export type CoverSpec = { preset: 1 | 2 | 3 | 4 | 5 | 6 } | { src: string; alt: string }

export type ProseBlock =
  | { type: 'paragraph'; content: ReactNode }
  | { type: 'heading'; level: 2 | 3; text: string; id?: string }
  | { type: 'list'; ordered?: boolean; items: ReactNode[] }
  | { type: 'quote'; content: ReactNode; cite?: string }
  | { type: 'code'; code: string; language?: string; caption?: string }
  | { type: 'callout'; tone?: 'neutral' | 'warning'; label?: string; content: ReactNode }
  | { type: 'stats'; items: { value: string; label: string }[] }
  | { type: 'figure'; cover: CoverSpec; caption?: string }
