import type { ReactNode } from 'react'
import type { BlogPost } from '../../lib/blog-types'
import type { LinkComponent } from '../../lib/link-component'

export type {
  BlogAuthor,
  BlogBlock,
  BlogCoverSpec,
  BlogPost,
  BlogTopic,
} from '../../lib/blog-types'

export type BlogVariant = 'editorial-list' | 'magazine-grid' | 'journal-rail'

/** `replies` is one level deep; replies of replies are ignored. `body` is plain text. */
export interface BlogComment {
  id: string
  author: { name: string; avatarSrc?: string; isAuthor?: boolean }
  postedAt: string // ISO 8601
  body: string
  replies?: BlogComment[]
}

export interface BlogChromeProps {
  // shared by index and post pages
  variant: BlogVariant
  logo?: ReactNode
  brand: string
  section?: string // default "Blog"
  nav?: { label: string; href: string; current?: boolean }[]
  footer?: ReactNode // replaces the default footer left slot
  onSubscribe?: (email: string) => Promise<void>
  linkComponent?: LinkComponent
  indexHref: string
  postHref: (post: BlogPost) => string
  /**
   * The year in the footer's copyright line; default the current year. Pin it in a statically
   * generated page, which otherwise prints the year it was built in.
   */
  year?: number
}

export interface BlogIndexPageProps extends BlogChromeProps {
  title: string
  description?: ReactNode
  posts: BlogPost[]
  /**
   * The selected topic id; `undefined` means all posts. Passing the key, even as `undefined`, makes
   * the filter controlled: it shows this topic until the prop changes, so pair it with
   * `onTopicChange`. Leave the key out for an uncontrolled filter that starts at `defaultTopic`.
   */
  topic?: string
  /** The starting topic of an uncontrolled filter (no `topic` key). */
  defaultTopic?: string
  /** Called with the topic id (or `undefined` for all) on every change asked for, in both modes. */
  onTopicChange?: (topicId: string | undefined) => void
}

export interface BlogPostPageProps extends BlogChromeProps {
  post: BlogPost
  posts: BlogPost[] // all posts, for previous / next and "Keep reading"
  indexTitle?: string // back-link text in Journal ("← Platform journal"); default "All posts"
  comments?: BlogComment[] // omit for no comments section
  onAddComment?: (input: { name: string; body: string; parentId?: string }) => Promise<void>
}
