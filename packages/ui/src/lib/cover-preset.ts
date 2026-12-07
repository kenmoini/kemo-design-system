import type { BlogPost } from './blog-types'

/** A stable preset (1 to 6) for a piece of text: the same text always gets the same one. Internal. */
export function hashPreset(text: string): 1 | 2 | 3 | 4 | 5 | 6 {
  let hash = 0
  for (const ch of text) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0
  return ((hash % 6) + 1) as 1 | 2 | 3 | 4 | 5 | 6
}

export function coverPreset(post: BlogPost): 1 | 2 | 3 | 4 | 5 | 6 {
  if (post.cover && 'preset' in post.cover) return post.cover.preset
  return hashPreset(post.slug)
}
