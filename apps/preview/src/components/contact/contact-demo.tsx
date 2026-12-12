'use client'
import { ContactPage, type ContactVariant } from '@kenmoini/ui'
import { useSearchParams } from 'next/navigation'
import { Suspense } from 'react'
import { contactContentFor, mockContactSubmit } from '@/lib/mock-contact'
import { useSiteChrome } from '@/lib/site-chrome'

/** The Contact page in the preview's site chrome, sending through the mock handler. */
function ContactDemoPage({
  variant,
  topic,
}: Readonly<{ variant: ContactVariant; topic?: string }>) {
  const chrome = useSiteChrome()
  return (
    <ContactPage
      variant={variant}
      chrome={chrome}
      content={contactContentFor(variant)}
      onSubmit={mockContactSubmit}
      defaultTopic={topic}
    />
  )
}

/**
 * The Contact page reading `?topic=` in the browser. The route is prerendered, so the topic is not
 * known there: the fallback is the page with the first topic chosen, and the page is drawn again with
 * the URL's topic once it is in the browser.
 */
export function ContactDemo({ variant }: Readonly<{ variant: ContactVariant }>) {
  return (
    <Suspense fallback={<ContactDemoPage variant={variant} />}>
      <ContactFromUrl variant={variant} />
    </Suspense>
  )
}

function ContactFromUrl({ variant }: Readonly<{ variant: ContactVariant }>) {
  // An unknown topic is ignored by the form (the first is chosen); a missing one is `undefined`.
  const topic = useSearchParams().get('topic') ?? undefined
  // The form reads its topic when it mounts, so a new `?topic=` mounts the page afresh.
  return <ContactDemoPage key={topic ?? ''} variant={variant} topic={topic} />
}
