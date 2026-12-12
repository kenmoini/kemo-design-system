'use client'
import { type CareersFilters, type CareersJob, CareersJobPage, CareersPage } from '@kenmoini/ui'
import { notFound, useSearchParams } from 'next/navigation'
import { Suspense, useMemo } from 'react'
import {
  careersApply,
  careersContact,
  careersContent,
  careersJobs,
  careersLocations,
  careersTeams,
  mockApplySubmit,
} from '@/lib/mock-careers'
import { useSiteChrome } from '@/lib/site-chrome'

const CAREERS_HREF = '/careers'
const NO_FILTERS: CareersFilters = { q: '', team: '', location: '' }

const jobHref = (job: CareersJob) => `${CAREERS_HREF}/${job.slug}`

/**
 * Puts the filters in the address, replacing the current history entry: filtering adds nothing to
 * the back button, and Next's router follows the new query without a navigation (so the page is
 * not drawn afresh and nothing scrolls). A filter that is "all" is left out. The URL is relative to
 * the address (a query alone, or the address's own path when no filter is set), so the export's
 * base path and trailing slash stay as they are. The hash is kept (the hero's `#open-roles`), so a
 * reload or a shared filtered address opens at the roles.
 */
function writeFilters({ q, team, location }: CareersFilters) {
  const params = new URLSearchParams()
  if (q) params.set('q', q)
  if (team) params.set('team', team)
  if (location) params.set('location', location)
  const query = params.toString()
  const { pathname, hash } = window.location
  window.history.replaceState(null, '', query ? `?${query}${hash}` : `${pathname}${hash}`)
}

/** The openings page in the preview's site chrome, its filters those of the address. */
function CareersList({ filters }: Readonly<{ filters: CareersFilters }>) {
  const chrome = useSiteChrome()
  return (
    <CareersPage
      chrome={chrome}
      content={careersContent}
      teams={careersTeams}
      locations={careersLocations}
      jobs={careersJobs}
      jobHref={jobHref}
      filters={filters}
      onFiltersChange={writeFilters}
    />
  )
}

/**
 * The openings page reading `?q=`, `?team=` and `?location=` in the browser. The route is
 * prerendered, so the query is not known there: the fallback is the page with no filters. Once in
 * the browser the page's filters are the address's on every render (an id that names nothing reads
 * as "all"), so a link to `/careers`, Back and Forward all bring the list in step with the address.
 * The page is never keyed on the query: it stays mounted as the query changes, and keeps what is
 * being typed.
 */
export function CareersListDemo() {
  return (
    <Suspense fallback={<CareersList filters={NO_FILTERS} />}>
      <CareersListFromUrl />
    </Suspense>
  )
}

function CareersListFromUrl() {
  const params = useSearchParams()
  // A missing parameter is "all"; a repeated one takes the first value.
  const q = params.get('q') ?? ''
  const team = params.get('team') ?? ''
  const location = params.get('location') ?? ''
  const filters = useMemo(() => ({ q, team, location }), [q, team, location])
  return <CareersList filters={filters} />
}

/** A role's page (`/careers/{slug}`), sending through the mock handler; the route has checked the slug. */
export function CareersJobDemo({ slug }: Readonly<{ slug: string }>) {
  const chrome = useSiteChrome()
  const job = careersJobs.find((candidate) => candidate.slug === slug)
  const team = careersTeams.find((candidate) => candidate.id === job?.team)
  if (!job || !team) notFound()
  return (
    <CareersJobPage
      chrome={chrome}
      job={job}
      team={team}
      careersHref={CAREERS_HREF}
      contact={careersContact}
      apply={careersApply}
      onSubmit={mockApplySubmit}
    />
  )
}
