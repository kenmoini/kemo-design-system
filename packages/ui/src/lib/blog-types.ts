import type { CoverSpec, ProseBlock } from './prose-types'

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

export type BlogCoverSpec = CoverSpec

export type BlogBlock = ProseBlock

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
