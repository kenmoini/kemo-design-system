import type { BlogPost } from './blog-types'

export function coverPreset(post: BlogPost): 1 | 2 | 3 | 4 | 5 | 6 {
  if (post.cover && 'preset' in post.cover) return post.cover.preset
  let hash = 0
  for (const ch of post.slug) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0
  return ((hash % 6) + 1) as 1 | 2 | 3 | 4 | 5 | 6
}
