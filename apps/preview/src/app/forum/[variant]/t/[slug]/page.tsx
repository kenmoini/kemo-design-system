import { type ForumVariant, forumVariants } from '@kenmoini/ui'
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { ForumTopicDemo } from '@/components/forum/forum-demo'
import { forumSlugs, forumTopics } from '@/lib/mock-forum'

interface ForumTopicRouteProps {
  params: Promise<{ variant: string; slug: string }>
}

// Only the seeded topics have a page. A topic created during a visit opens on `t?slug=` instead
// (`forumTopicHref`), so any other slug is a 404 answered by the server.
export const dynamicParams = false

export function generateStaticParams() {
  return Object.keys(forumVariants).flatMap((variant) =>
    forumSlugs.map((slug) => ({ variant, slug })),
  )
}

/** The variation and slug a URL names; an unknown variation is a 404. The slug is not checked here:
 * `dynamicParams = false` already answers 404 for any slug `generateStaticParams` did not list. */
async function resolveTopic(params: ForumTopicRouteProps['params']) {
  const { variant, slug } = await params
  if (!Object.hasOwn(forumVariants, variant)) notFound()
  return { variant: variant as ForumVariant, slug }
}

export async function generateMetadata({ params }: ForumTopicRouteProps): Promise<Metadata> {
  const { slug } = await resolveTopic(params)
  // `find` can return nothing as far as the types go; every listed slug is a seeded topic's, so the
  // fallback never shows.
  return { title: forumTopics.find((topic) => topic.slug === slug)?.title ?? 'Topic' }
}

export default async function ForumTopicRoute({ params }: ForumTopicRouteProps) {
  const { variant, slug } = await resolveTopic(params)
  return <ForumTopicDemo variant={variant} slug={slug} />
}
