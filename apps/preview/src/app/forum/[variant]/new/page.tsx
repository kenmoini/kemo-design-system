import { type ForumVariant, forumVariants, vocabulary } from '@kenmoini/ui'
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { ForumComposerFromUrl } from '@/components/forum/forum-demo'

interface ForumComposerRouteProps {
  params: Promise<{ variant: string }>
}

export function generateStaticParams() {
  return Object.keys(forumVariants).map((variant) => ({ variant }))
}

/** The variation a URL names; an unknown one is a 404. */
async function resolveVariant(params: ForumComposerRouteProps['params']) {
  const { variant } = await params
  if (!Object.hasOwn(forumVariants, variant)) notFound()
  return variant as ForumVariant
}

export async function generateMetadata({ params }: ForumComposerRouteProps): Promise<Metadata> {
  const variant = await resolveVariant(params)
  return { title: vocabulary[variant].composerHeading }
}

export default async function ForumComposerRoute({ params }: ForumComposerRouteProps) {
  const variant = await resolveVariant(params)
  return <ForumComposerFromUrl variant={variant} />
}
