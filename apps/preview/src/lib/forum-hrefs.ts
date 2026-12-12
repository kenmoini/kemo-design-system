import type { ForumVariant } from '@kenmoini/ui'
import { forumSlugs } from '@/lib/mock-forum'

/** The front page of a variation. */
export const forumIndexHref = (variant: ForumVariant) => `/forum/${variant}`

/**
 * A topic's page. A seeded topic has its own prerendered page; one created in the visit has none
 * (a static host can't make it), so it opens on the one placeholder page that reads its slug from
 * the query.
 */
export function forumTopicHref(variant: ForumVariant, slug: string) {
  if (forumSlugs.includes(slug)) return `${forumIndexHref(variant)}/t/${slug}`
  return `${forumIndexHref(variant)}/t?${new URLSearchParams({ slug })}`
}
