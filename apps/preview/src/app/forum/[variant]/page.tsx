import { type ForumVariant, forumVariants } from '@kenmoini/ui'
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { ForumIndexFromUrl } from '@/components/forum/forum-demo'

interface ForumIndexRouteProps {
  params: Promise<{ variant: string }>
}

export function generateStaticParams() {
  return Object.keys(forumVariants).map((variant) => ({ variant }))
}

/** The variation a URL names; an unknown one is a 404. */
async function resolveVariant(params: ForumIndexRouteProps['params']) {
  const { variant } = await params
  if (!Object.hasOwn(forumVariants, variant)) notFound()
  return variant as ForumVariant
}

export async function generateMetadata({ params }: ForumIndexRouteProps): Promise<Metadata> {
  const variant = await resolveVariant(params)
  return { title: forumVariants[variant].title }
}

export default async function ForumIndexRoute({ params }: ForumIndexRouteProps) {
  const variant = await resolveVariant(params)
  return <ForumIndexFromUrl variant={variant} />
}
