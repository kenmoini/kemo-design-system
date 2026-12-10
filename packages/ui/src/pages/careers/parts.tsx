'use client'
import { ArrowDownIcon, ArrowRightIcon } from 'lucide-react'
import { type ComponentProps, type MouseEvent, type ReactNode, useMemo } from 'react'
import { css } from '../../../styled-system/css'
import { styled } from '../../../styled-system/jsx'
import { SelectField } from '../../components/forms/form-fields'
import { HostLink } from '../../components/host-link/host-link'
import { LinkButton } from '../../components/link-button/link-button'
import { type SearchBinding, SearchField } from '../../components/search-field/search-field'
import { Badge, Button, Card, Heading, Link } from '../../components/ui'
import type { LinkComponent } from '../../lib/link-component'
import type { CareersLabels } from './content'
import type { CareersJob, CareersJobPageProps, CareersLocation, CareersTeam } from './types'

/** The two pages' parts, private to the family. */

/** `mailto:`, `tel:` and absolute URLs are plain anchors; any other href is a site path. */
export const isPlainHref = (href: string) => /^(mailto:|tel:|https?:)/i.test(href)

/**
 * What a role's summary button focuses in the apply card: the form's first input that can take
 * typing (not the CV's hidden file input, not a disabled one), which is Full name while the form
 * shows; once the confirmation has replaced the form, its heading, the card's one element focusable
 * from script. `null` when the card holds neither.
 */
export const applyFocusTarget = (card: HTMLElement) =>
  card.querySelector<HTMLElement>('form input:not([type="file"]):not(:disabled)') ??
  card.querySelector<HTMLElement>('h2[tabindex="-1"]')

// The selects' "all" option. A select shows an empty value as its faint placeholder; "All teams" is
// a chosen option drawn as text, so it needs a value of its own (no team or location id may be "*").
const ALL = '*'

const withAll = (all: string, items: { id: string; label: string }[]) => [
  { value: ALL, label: all },
  ...items.map((item) => ({ value: item.id, label: item.label })),
]

export interface FilterRowProps {
  search: SearchBinding
  onClearSearch: () => void
  teams: CareersTeam[]
  locations: CareersLocation[]
  /** The chosen team's id; `''` is "all". */
  team: string
  /** The chosen location's id; `''` is "all". */
  location: string
  onTeamChange: (id: string) => void
  onLocationChange: (id: string) => void
  /** The count's sentence, the search box's label line. */
  count: ReactNode
  /** Drawn at the end of the count's line: "Clear filters", or nothing. */
  clear?: ReactNode
  labels: CareersLabels
}

/**
 * The search box and the two selects, one height, each with a line under it: the count (and
 * "Clear filters" at its end) under the search box, each select's own label under the select. In
 * a row from `md`, the search box the widest; below `md` the search box and its line on a row of
 * their own above the selects side by side. The selects' labels come first in the DOM and are
 * drawn under (`labelBelow`); the column's gap is the select root's, so the three lines share one
 * top.
 */
export function FilterRow({
  search,
  onClearSearch,
  teams,
  locations,
  team,
  location,
  onTeamChange,
  onLocationChange,
  count,
  clear,
  labels,
}: FilterRowProps) {
  const teamOptions = useMemo(() => withAll(labels.allTeams, teams), [labels.allTeams, teams])
  const locationOptions = useMemo(
    () => withAll(labels.allLocations, locations),
    [labels.allLocations, locations],
  )
  return (
    <styled.div
      display="grid"
      gridTemplateColumns={{ base: '1fr 1fr', md: '1.3fr 1fr 1fr' }}
      columnGap="3"
      rowGap="4"
      // The list starts 32px under the label lines: the first group's top margin (24px), or the
      // empty result's (20px), collapses into this larger one.
      mb="8"
    >
      <styled.div
        gridColumn={{ base: '1 / -1', md: 'auto' }}
        minW="0"
        display="flex"
        flexDirection="column"
        gap="1.5"
      >
        <SearchField
          size="md"
          binding={search}
          placeholder={labels.search}
          clear={{ label: labels.clearSearch, onClear: onClearSearch }}
        />
        {/* Drawn as the selects' labels are (Park's select label). Not a live region: the hidden
            status announces the count. */}
        <styled.div display="flex" alignItems="baseline" justifyContent="space-between" gap="3">
          <styled.p m="0" textStyle="sm" fontWeight="medium" color="fg.default">
            {count}
          </styled.p>
          {clear}
        </styled.div>
      </styled.div>
      <styled.div minW="0">
        <SelectField
          label={labels.team}
          labelBelow
          options={teamOptions}
          value={team || ALL}
          onChange={(id) => onTeamChange(id === ALL ? '' : id)}
        />
      </styled.div>
      <styled.div minW="0">
        <SelectField
          label={labels.location}
          labelBelow
          options={locationOptions}
          value={location || ALL}
          onChange={(id) => onLocationChange(id === ALL ? '' : id)}
        />
      </styled.div>
    </styled.div>
  )
}

/** A "Clear filters" button's focus handlers: the page watches which one has focus. */
type FocusHandlers = Pick<ComponentProps<'button'>, 'onFocus' | 'onBlur'>

/** "Clear filters" at the end of the count's line: a button drawn as a text link. */
export function ClearFilters({
  onClick,
  children,
  ...focus
}: { onClick: () => void; children: ReactNode } & FocusHandlers) {
  return (
    <Link asChild textStyle="sm" color="fg.default" flex="none">
      <button type="button" onClick={onClick} {...focus}>
        {children}
      </button>
    </Link>
  )
}

/**
 * The count for assistive technology: a hidden live region, always mounted, so each new sentence
 * is announced once. The visible count is plain text.
 */
export function CountStatus({ children }: { children: string | null }) {
  return (
    <styled.p srOnly role="status" aria-live="polite">
      {children}
    </styled.p>
  )
}

/** A team's `h3`, with the number of its roles shown, over its rows. */
export function TeamGroup({
  title,
  count,
  children,
}: {
  title: string
  count: string
  children: ReactNode
}) {
  return (
    <styled.div mt="6">
      <Heading as="h3" textStyle="md" fontWeight="semibold" m="0" pb="2">
        {title}{' '}
        <styled.span ms="1" textStyle="sm" fontWeight="normal" color="fg.muted">
          {count}
        </styled.span>
      </Heading>
      <styled.ul
        role="list"
        listStyle="none"
        m="0"
        p="0"
        borderBottomWidth="1px"
        borderColor="border"
      >
        {children}
      </styled.ul>
    </styled.div>
  )
}

// The title's link covers its whole row (the `li` is `position: relative`), so the row is one
// target named by the title alone; the line and the pay band are text after it.
const rowLink = css({
  display: 'block',
  textStyle: 'md',
  fontWeight: 'medium',
  color: 'fg.default',
  textDecoration: 'none',
  _after: { content: '""', position: 'absolute', inset: '0', borderRadius: 'l2' },
  _hover: { textDecoration: 'underline', textUnderlineOffset: '2px' },
  _focusVisible: { outline: 'none', _after: { outline: '2px solid', outlineOffset: '2px' } },
})
// On phones the row aligns to the top, so the arrow is nudged level with the title's first line.
const arrow = css({ boxSize: '4', flex: 'none', color: 'fg.muted', mt: { base: '1', md: '0' } })

/**
 * A role: the title (the link), a line with its location and type, the pay band and an arrow. The
 * pay band is at the row's end from `md` and under the line below it; the copy not in use is
 * `display: none`, so it is hidden from everyone.
 */
export function RoleRow({
  job,
  href,
  linkComponent,
}: {
  job: CareersJob
  href: string
  linkComponent?: LinkComponent
}) {
  return (
    <styled.li
      position="relative"
      display="flex"
      alignItems={{ base: 'flex-start', md: 'center' }}
      gap="4"
      py="4"
      borderTopWidth="1px"
      borderColor="border"
    >
      <styled.div flex="1" minW="0">
        <HostLink as={linkComponent} href={href} className={rowLink}>
          {job.title}
        </HostLink>
        <styled.span display="block" textStyle="sm" color="fg.muted" mt="0.5">
          {`${job.location} · ${job.type}`}
        </styled.span>
        {job.pay ? (
          <styled.span display={{ base: 'block', md: 'none' }} textStyle="sm" color="fg.muted">
            {job.pay}
          </styled.span>
        ) : null}
      </styled.div>
      {job.pay ? (
        <styled.span
          display={{ mdDown: 'none' }}
          flex="none"
          textStyle="sm"
          color="fg.muted"
          whiteSpace="nowrap"
        >
          {job.pay}
        </styled.span>
      ) : null}
      <ArrowRightIcon aria-hidden="true" className={arrow} />
    </styled.li>
  )
}

/**
 * In place of the groups when nothing matches: a dashed box with the way back. Its dashes are the
 * inputs' border colour, as the playback draws them: the dividers' colour leaves a dashed line too
 * faint to see on the canvas, in either theme.
 */
export function EmptyResult({
  title,
  body,
  action,
  onAction,
  ...focus
}: {
  title: string
  body: string
  action: string
  onAction: () => void
} & FocusHandlers) {
  return (
    <styled.div
      mt="5"
      display="flex"
      flexDirection="column"
      alignItems="center"
      gap="1"
      p={{ base: '6', md: '8' }}
      textAlign="center"
      borderWidth="1px"
      borderStyle="dashed"
      borderColor="gray.outline.border"
      borderRadius="l3"
    >
      <styled.p m="0" textStyle="md" fontWeight="semibold">
        {title}
      </styled.p>
      <styled.p m="0" textStyle="sm" color="fg.muted">
        {body}
      </styled.p>
      <Button type="button" variant="outline" size="sm" mt="3" onClick={onAction} {...focus}>
        {action}
      </Button>
    </styled.div>
  )
}

/** A role's tags under its title (location, type, pay band): a list, so each is read as one item. */
export function JobTags({ tags }: { tags: string[] }) {
  return (
    <styled.ul
      role="list"
      listStyle="none"
      p="0"
      mt="3"
      mb="0"
      display="flex"
      flexWrap="wrap"
      gap="2"
    >
      {tags.map((tag, index) => (
        <li key={`${index}-${tag}`}>
          <Badge variant="subtle" size="xl">
            {tag}
          </Badge>
        </li>
      ))}
    </styled.ul>
  )
}

// The address in the summary card's foot, a text link as Contact draws one.
const textLink = css({
  color: 'fg.default',
  textDecoration: 'underline',
  textUnderlineOffset: '2px',
  overflowWrap: 'anywhere',
  rounded: 'l1',
  focusVisibleRing: 'outside',
})

export interface JobSummaryProps {
  /** The card's accessible name. */
  label: string
  /** The button: its words, where it leads (the apply card's hash) and what else a press does. */
  action: string
  actionHref: string
  onAction: (event: MouseEvent<HTMLElement>) => void
  /** The facts the host gave, in order; the card draws each as a term and its value. */
  facts: { label: string; value: string }[]
  contact?: CareersJobPageProps['contact']
  /** The words before the contact address. */
  questions: string
  linkComponent?: LinkComponent
  /** Places the card in the page's grid. */
  className?: string
}

/**
 * A role's summary card, an `aside` named by `label`: a button down to the apply card (the card's
 * width below `md` and from `lg`, its own between), the facts (two across, one per row from `lg`,
 * where the card has a narrow column), and the "Questions?" line when there is an address.
 */
export function JobSummary({
  label,
  action,
  actionHref,
  onAction,
  facts,
  contact,
  questions,
  linkComponent,
  className,
}: JobSummaryProps) {
  return (
    <Card.Root asChild variant="outline" p="5" className={className}>
      <aside aria-label={label}>
        {/* Full width on a phone and in the narrow column from `lg`; between, where the card runs
            the page's width, it keeps its own width rather than becoming a page-wide bar (the card
            is a flex column, so the button is kept from stretching too). */}
        <LinkButton
          href={actionHref}
          variant="solid"
          size="md"
          w={{ base: 'full', md: 'auto', lg: 'full' }}
          alignSelf="flex-start"
          onClick={onAction}
        >
          {action}
          <ArrowDownIcon aria-hidden="true" />
        </LinkButton>
        <styled.dl
          display="grid"
          gridTemplateColumns={{ base: 'repeat(2, minmax(0, 1fr))', lg: 'minmax(0, 1fr)' }}
          columnGap="4"
          rowGap="3"
          mt="5"
          mb="0"
        >
          {facts.map((fact, index) => (
            <div key={`${index}-${fact.label}`}>
              <styled.dt textStyle="sm" color="fg.muted">
                {fact.label}
              </styled.dt>
              <styled.dd m="0" textStyle="md" fontWeight="medium" overflowWrap="anywhere">
                {fact.value}
              </styled.dd>
            </div>
          ))}
        </styled.dl>
        {contact ? (
          <styled.p textStyle="sm" color="fg.muted" mt="5" mb="0">
            {questions}{' '}
            <HostLink
              as={isPlainHref(contact.href) ? undefined : linkComponent}
              href={contact.href}
              className={textLink}
            >
              {contact.label}
            </HostLink>
          </styled.p>
        ) : null}
      </aside>
    </Card.Root>
  )
}
