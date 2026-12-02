import type { ReactNode } from 'react'

export interface BlogAuthor {
  id: string
  name: string
  role?: string
  avatarSrc?: string
}

export interface BlogTopic {
  id: string
  label: string
}

export type BlogCoverSpec = { preset: 1 | 2 | 3 | 4 | 5 | 6 } | { src: string; alt: string }

export type BlogBlock =
  | { type: 'paragraph'; content: ReactNode }
  | { type: 'heading'; level: 2 | 3; text: string; id?: string }
  | { type: 'list'; ordered?: boolean; items: ReactNode[] }
  | { type: 'quote'; content: ReactNode; cite?: string }
  | { type: 'code'; code: string; language?: string; caption?: string }
  | { type: 'callout'; tone?: 'neutral' | 'warning'; label?: string; content: ReactNode }
  | { type: 'stats'; items: { value: string; label: string }[] }
  | { type: 'figure'; cover: BlogCoverSpec; caption?: string }

export interface BlogPost {
  slug: string // unique; used for keys and derived cover preset
  title: string
  summary: string
  topic: BlogTopic
  author: BlogAuthor
  publishedAt: string // ISO 8601
  readingMinutes: number
  featured?: boolean
  cover?: BlogCoverSpec
  tags?: string[]
  body: BlogBlock[]
}
