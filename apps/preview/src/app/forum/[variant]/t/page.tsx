import { type ForumVariant, forumVariants } from '@kenmoini/ui'
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { ForumCreatedTopicDemo } from '@/components/forum/forum-demo'

interface ForumCreatedTopicRouteProps {
  params: Promise<{ variant: string }>
}

// The one page every topic created during a visit opens on: a static host has no page for a slug
// it didn't build, so the slug comes in the query and the browser finds the topic in its state.
export function generateStaticParams() {
  return Object.keys(forumVariants).map((variant) => ({ variant }))
}

export const metadata: Metadata = { title: 'Topic' }

export default async function ForumCreatedTopicRoute({ params }: ForumCreatedTopicRouteProps) {
  const { variant } = await params
  if (!Object.hasOwn(forumVariants, variant)) notFound()
  return <ForumCreatedTopicDemo variant={variant as ForumVariant} />
}
