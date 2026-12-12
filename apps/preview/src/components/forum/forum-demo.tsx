'use client'
import {
  ForumCategoryPage,
  type ForumChromeProps,
  ForumComposerPage,
  ForumIndexPage,
  ForumTopicPage,
  type ForumVariant,
  Link,
  vocabulary,
} from '@kenmoini/ui'
import NextLink from 'next/link'
import { notFound, useRouter, useSearchParams } from 'next/navigation'
import { Fragment, Suspense } from 'react'
import { BrandMark } from '@/components/brand-mark'
import { useForumDemo } from '@/components/forum/forum-demo-shell'
import { forumIndexHref, forumTopicHref } from '@/lib/forum-hrefs'
import type { ForumState } from '@/lib/forum-reducer'
import { footerLinks, forumDocs } from '@/lib/mock-forum'
import { useHydrated } from '@/lib/use-hydrated'

/** Which forum page the chrome is for. */
type ForumPage = 'front' | 'category' | 'topic' | 'composer'

/** Guidelines · Code of conduct · Status. */
function ForumFooter({ variant }: Readonly<{ variant: ForumVariant }>) {
  return footerLinks(variant).map((link, index) => (
    <Fragment key={link.label}>
      {index > 0 ? ' · ' : null}
      <Link variant="plain" fontWeight="normal" color="inherit" asChild>
        <NextLink href={link.href}>{link.label}</NextLink>
      </Link>
    </Fragment>
  ))
}

/**
 * What every forum page of `variant` shares: the brand, the hrefs, the clock and the viewer.
 * `navigate` is the router's: the top bar's search on a topic or composer page then moves on
 * client-side, so the demo's state (held above the pages) survives the trip.
 */
function chrome(
  variant: ForumVariant,
  page: ForumPage,
  state: ForumState,
  navigate: (href: string) => void,
): ForumChromeProps {
  const indexHref = forumIndexHref(variant)
  const nav: NonNullable<ForumChromeProps['nav']> = [
    { label: vocabulary[variant].sectionLabel, href: indexHref, current: page === 'front' },
  ]
  // The Discussions rail's category list, on the pages that have the rail.
  if (variant === 'discussions' && (page === 'front' || page === 'category')) {
    nav.push({ label: 'Categories', href: '#categories' })
  }
  return {
    variant,
    logo: <BrandMark letter="K" />,
    brand: 'Kemo',
    nav,
    footer: <ForumFooter variant={variant} />,
    // The footer's year from the demo's clock, never the wall clock's.
    year: new Date(state.now).getUTCFullYear(),
    now: state.now,
    viewer: state.viewer,
    linkComponent: NextLink,
    indexHref,
    signInHref: '/login',
    categoryHref: (category) => `${indexHref}/c/${category.id}`,
    topicHref: (topic) => forumTopicHref(variant, topic.slug),
    composerHref: (category) =>
      category ? `${indexHref}/new?category=${category.id}` : `${indexHref}/new`,
    searchHref: (query) => `${indexHref}?q=${encodeURIComponent(query)}`,
    navigate,
  }
}

/** The front page (`/forum/{variant}`), searching for `query` when given. */
export function ForumIndexDemo({
  variant,
  query,
}: Readonly<{ variant: ForumVariant; query?: string }>) {
  const { state, topics } = useForumDemo()
  const router = useRouter()
  return (
    <ForumIndexPage
      {...chrome(variant, 'front', state, router.push)}
      title="Kemo Community"
      description="Questions, answers and release talk from the people who run Kemo Console."
      categories={state.categories}
      topics={topics}
      memberCount={412}
      defaultQuery={query}
    />
  )
}

/**
 * The front page reading `?q=` in the browser. The route is prerendered, so the query is not known
 * there: the fallback is the page without it, and the query is applied once the page is in the browser.
 */
export function ForumIndexFromUrl({ variant }: Readonly<{ variant: ForumVariant }>) {
  return (
    <Suspense fallback={<ForumIndexDemo variant={variant} />}>
      <ForumIndexWithQuery variant={variant} />
    </Suspense>
  )
}

function ForumIndexWithQuery({ variant }: Readonly<{ variant: ForumVariant }>) {
  // A missing `?q=` is `undefined`; an empty one stays `''`; a repeated one takes the first value.
  const q = useSearchParams().get('q') ?? undefined
  // `?q=` only seeds the page's search (`defaultQuery`), so a new `?q=` (or none, through the brand
  // link from a search) starts the page afresh rather than keeping the last results.
  return <ForumIndexDemo key={q ?? ''} variant={variant} query={q} />
}

/** A category page (`/forum/{variant}/c/{categoryId}`); the route has checked the id. */
export function ForumCategoryDemo({
  variant,
  categoryId,
}: Readonly<{ variant: ForumVariant; categoryId: string }>) {
  const { state, topics } = useForumDemo()
  const router = useRouter()
  const category = state.categories.find((c) => c.id === categoryId)
  if (!category) notFound()
  return (
    <ForumCategoryPage
      {...chrome(variant, 'category', state, router.push)}
      category={category}
      categories={state.categories}
      topics={topics}
    />
  )
}

/**
 * A topic (`/forum/{variant}/t/{slug}`), every action wired to the layout's state.
 *
 * A slug the state doesn't have is a 404, decided here in the browser: the page is prerendered
 * without the topics created in this visit. The route of a seeded topic never gets an unknown slug
 * (the server answers 404 itself); the placeholder page does, from `?slug=`, and its server render
 * is empty until the browser has hydrated and can look the slug up.
 */
export function ForumTopicDemo({
  variant,
  slug,
}: Readonly<{ variant: ForumVariant; slug: string }>) {
  const { state, topics, reply, react, vote, accept, follow } = useForumDemo()
  const router = useRouter()
  const hydrated = useHydrated()
  const topic = state.topics[slug]
  const category = topic && state.categories.find((c) => c.id === topic.categoryId)
  if (!topic || !category) {
    if (hydrated) notFound()
    return null
  }
  // Only the asker (or staff) marks the accepted answer.
  const canAccept = topic.author.id === state.viewer.id || state.viewer.role === 'staff'

  return (
    <ForumTopicPage
      {...chrome(variant, 'topic', state, router.push)}
      topic={topic}
      category={category}
      related={topics.filter((t) => t.slug !== slug)}
      categories={state.categories}
      docs={forumDocs}
      onReply={(input) => reply(slug, input)}
      onReact={(postId, emoji) => react(slug, postId, emoji)}
      onVote={(postId, direction) => vote(slug, postId, direction)}
      onAcceptAnswer={canAccept ? (postId) => accept(slug, postId) : undefined}
      onFollow={(_topicId, following) => follow(slug, following)}
    />
  )
}

/** The composer (`/forum/{variant}/new`), with `categoryId` chosen when given; lands on the new topic. */
export function ForumComposerDemo({
  variant,
  categoryId,
}: Readonly<{ variant: ForumVariant; categoryId?: string }>) {
  const { state, create } = useForumDemo()
  const router = useRouter()
  const category = state.categories.find((c) => c.id === categoryId)
  return (
    <ForumComposerPage
      {...chrome(variant, 'composer', state, router.push)}
      categories={state.categories}
      defaultCategoryId={category?.id}
      cancelHref={
        category ? `${forumIndexHref(variant)}/c/${category.id}` : forumIndexHref(variant)
      }
      onCreateTopic={async (values) => {
        const slug = await create(values)
        router.push(forumTopicHref(variant, slug))
      }}
    />
  )
}

/** The composer reading `?category=` in the browser; the fallback is the composer with none chosen. */
export function ForumComposerFromUrl({ variant }: Readonly<{ variant: ForumVariant }>) {
  return (
    <Suspense fallback={<ForumComposerDemo variant={variant} />}>
      <ForumComposerWithCategory variant={variant} />
    </Suspense>
  )
}

function ForumComposerWithCategory({ variant }: Readonly<{ variant: ForumVariant }>) {
  const category = useSearchParams().get('category') ?? undefined
  return <ForumComposerDemo variant={variant} categoryId={category} />
}

/**
 * The placeholder page of a topic created in this visit (`/forum/{variant}/t?slug=`), which no
 * prerendered page of its own can hold. Without a slug it is a 404 once in the browser.
 */
export function ForumCreatedTopicDemo({ variant }: Readonly<{ variant: ForumVariant }>) {
  return (
    <Suspense fallback={null}>
      <ForumTopicFromUrl variant={variant} />
    </Suspense>
  )
}

function ForumTopicFromUrl({ variant }: Readonly<{ variant: ForumVariant }>) {
  const slug = useSearchParams().get('slug')
  const hydrated = useHydrated()
  if (!slug) {
    if (hydrated) notFound()
    return null
  }
  return <ForumTopicDemo variant={variant} slug={slug} />
}
