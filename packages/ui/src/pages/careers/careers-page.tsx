'use client'
import { type FocusEvent, useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import { styled } from '../../../styled-system/jsx'
import { LinkButton } from '../../components/link-button'
import {
  CtaBand,
  FeatureGrid,
  Hero,
  MarketingSection,
  SectionHeading,
  StatsBand,
} from '../../components/marketing'
import { SiteLayout } from '../../layouts/site-layout'
import { useSearchQuery } from '../../lib/use-search-query'
import { careersLabels } from './content'
import { filterCareersJobs, knownCareersFilters } from './filter'
import {
  ClearFilters,
  CountStatus,
  EmptyResult,
  FilterRow,
  isPlainHref,
  RoleRow,
  TeamGroup,
} from './parts'
import type { CareersFilters, CareersPageProps } from './types'

const NO_FILTERS: CareersFilters = { q: '', team: '', location: '' }
const ROLES_ID = 'open-roles'

const same = (a: CareersFilters, b: CareersFilters) =>
  a.q === b.q && a.team === b.team && a.location === b.location

/**
 * The openings page inside the site layout, under the overlay bar: the hero (its link jumps to the
 * roles), the stats band, how we work, the open roles under a search box and two selects, grouped
 * by team, and a closing band. A section without content is left out; with no roles at all the
 * hero's link, the filters and the count go and the section says so.
 */
export function CareersPage({
  chrome,
  content,
  teams,
  locations,
  jobs,
  jobHref,
  filters,
  defaultFilters,
  onFiltersChange,
  labels,
}: CareersPageProps) {
  const text = { ...careersLabels, ...labels }
  const { hero, stats, values, roles, closing } = content
  const link = chrome.linkComponent
  const headingId = useId()

  const controlled = filters !== undefined
  const [own, setOwn] = useState<CareersFilters>(() => ({ ...NO_FILTERS, ...defaultFilters }))
  // What the page shows: the host's filters or its own, an id that names nothing read as "all".
  const shown = knownCareersFilters(filters ?? own, teams, locations)
  // The filters a change builds on: the last ones chosen here or received. A render that brings no
  // new filters (a key typed) leaves them, so a search committed before the host has echoed a
  // select carries that select. Written once a render is committed, never during one, so a render
  // React discards is never built on.
  const latest = useRef(shown)
  const received = useRef(shown)
  useLayoutEffect(() => {
    if (same(shown, received.current)) return
    received.current = shown
    latest.current = shown
  })
  const resetting = useRef(false)

  const change = (next: CareersFilters) => {
    if (same(next, latest.current)) return
    latest.current = next
    if (!controlled) setOwn(next)
    onFiltersChange?.(next)
  }

  // The typed text is the hook's own; it commits 300 ms after the last key. Controlled, the hook
  // follows `filters.q`: an echo of a search the host has not caught up with leaves the box as
  // typed, and any other new `q` replaces it; uncontrolled, nothing outside the box writes to it.
  // "Clear filters" empties the box through the hook too (which also drops a pending commit), and
  // the one change it reports is the whole reset.
  const searchRef = useRef<HTMLInputElement | null>(null)
  const onQueryChange = (q: string) =>
    change(resetting.current ? NO_FILTERS : { ...latest.current, q })
  const { input, setInput, commit, clear } = useSearchQuery(
    controlled ? { query: shown.q, onQueryChange } : { defaultQuery: own.q, onQueryChange },
  )
  const clearAll = () => {
    resetting.current = true
    try {
      clear()
    } finally {
      resetting.current = false
    }
    // The pressed control is gone: the search box is where filtering starts again.
    searchRef.current?.focus()
  }

  // A focused "Clear filters" that a commit removes (the search emptied, or the count's button
  // swapped for the box's) hands focus to the search box rather than to the page.
  const focusedClear = useRef<HTMLElement | null>(null)
  const clearFocus = {
    onFocus: (e: FocusEvent<HTMLElement>) => {
      focusedClear.current = e.currentTarget
    },
    onBlur: (e: FocusEvent<HTMLElement>) => {
      if (e.currentTarget.isConnected) focusedClear.current = null
    },
  }
  useEffect(() => {
    const button = focusedClear.current
    if (!button || button.isConnected) return
    focusedClear.current = null
    const active = document.activeElement
    if (active === null || active === document.body) searchRef.current?.focus()
  })

  const total = filterCareersJobs(jobs, teams, NO_FILTERS).length
  const results = filterCareersJobs(jobs, teams, shown, locations)
  const filtered = shown.q.trim() !== '' || shown.team !== '' || shown.location !== ''
  const sentence =
    total === 0 ? null : filtered ? text.filteredCount(results.length, total) : text.count(total)
  const groups = teams
    .map((team) => ({ team, jobs: results.filter((job) => job.team === team.id) }))
    .filter((group) => group.jobs.length > 0)

  const hasStats = (stats?.items.length ?? 0) > 0
  return (
    <SiteLayout {...chrome} header="overlay">
      {/* The bottom padding is the section spacing again, between the last section and the footer. */}
      <styled.div pb={{ base: '12', md: '16' }}>
        <Hero
          eyebrow={hero.eyebrow}
          title={hero.title}
          lede={hero.lede}
          align="start"
          overlap={hasStats}
          actions={
            total > 0 ? (
              <LinkButton href={`#${ROLES_ID}`} variant="solid" size="lg">
                {text.heroAction(total)}
              </LinkButton>
            ) : undefined
          }
        />
        {stats && hasStats ? <StatsBand label={stats.label} items={stats.items} overlap /> : null}
        {values && values.items.length > 0 ? (
          <MarketingSection>
            <SectionHeading title={values.title} description={values.description} />
            <FeatureGrid items={values.items} columns={3} />
          </MarketingSection>
        ) : null}
        {/* The hero's link lands here: the browser focuses the section, so the next Tab reaches
            the search box. */}
        <MarketingSection id={ROLES_ID} tabIndex={-1} outline="none" aria-labelledby={headingId}>
          <SectionHeading id={headingId} title={roles.title} />
          {total === 0 ? (
            <styled.p m="0" color="fg.muted">
              {text.none}
            </styled.p>
          ) : (
            <>
              <FilterRow
                search={{ value: input, onChange: setInput, onSubmit: commit, inputRef: searchRef }}
                onClearSearch={clear}
                teams={teams}
                locations={locations}
                team={shown.team}
                location={shown.location}
                onTeamChange={(team) => change({ ...latest.current, team })}
                onLocationChange={(location) => change({ ...latest.current, location })}
                labels={text}
              />
              {/* Not a live region: the hidden status below announces it. */}
              <styled.div
                display="flex"
                alignItems="baseline"
                justifyContent="space-between"
                gap="3"
                mt="4"
              >
                <styled.p m="0" textStyle="sm" color="fg.muted">
                  {sentence}
                </styled.p>
                {filtered && results.length > 0 ? (
                  <ClearFilters onClick={clearAll} {...clearFocus}>
                    {text.clear}
                  </ClearFilters>
                ) : null}
              </styled.div>
              {results.length === 0 ? (
                <EmptyResult
                  title={text.emptyTitle}
                  body={text.emptyBody}
                  action={text.clear}
                  onAction={clearAll}
                  {...clearFocus}
                />
              ) : (
                groups.map((group) => (
                  <TeamGroup
                    key={group.team.id}
                    title={group.team.label}
                    count={text.teamCount(group.jobs.length)}
                  >
                    {group.jobs.map((job) => (
                      <RoleRow key={job.slug} job={job} href={jobHref(job)} linkComponent={link} />
                    ))}
                  </TeamGroup>
                ))
              )}
            </>
          )}
          <CountStatus>{sentence}</CountStatus>
        </MarketingSection>
        {closing ? (
          <CtaBand
            title={closing.title}
            description={closing.description}
            actions={
              <LinkButton
                href={closing.action.href}
                linkComponent={isPlainHref(closing.action.href) ? undefined : link}
                variant="solid"
                size="md"
              >
                {closing.action.label}
              </LinkButton>
            }
          />
        ) : null}
      </styled.div>
    </SiteLayout>
  )
}
