import type { ReactNode } from 'react'
import type { FeatureGridItem, StatsBandItem } from '../../components/marketing'
import type { SiteChrome } from '../../layouts/site-layout'
import type { LinkComponent } from '../../lib/link-component'
import type { ProseBlock } from '../../lib/prose-types'
import type { CareersApplyLabels, CareersLabels } from './content'
import type { CareersApplyValues } from './schemas'

/** A team the roles are grouped under, in the order the host gives. */
export interface CareersTeam {
  id: string
  label: string
}

/** A place a role can be open to; the location select lists these. */
export interface CareersLocation {
  id: string
  label: string
}

/** One open role. */
export interface CareersJob {
  /** The role's address segment; the host builds the href from it through `jobHref`. */
  slug: string
  title: string
  /** A team's id. A role whose team names none of the page's teams is not listed. */
  team: string
  /** The words shown for where the role is open ("Remote, Europe"). */
  location: string
  /** The location ids the role matches; a role open anywhere lists them all. */
  locations: string[]
  /** "Full-time", "Contract" and the like. */
  type: string
  /** The pay band, as shown ("€95k to €120k"). */
  pay?: string
  /** When the role was posted, as shown: the host's string, never computed from the clock. */
  posted?: string
  /** The role's text, drawn on its own page. */
  body: ProseBlock[]
}

/** The three filters of the openings page. An empty string is "all". */
export interface CareersFilters {
  /** The committed search, matched against a role's title and its team's label. */
  q: string
  /** A team's id. */
  team: string
  /** A location's id. */
  location: string
}

/** Everything the openings page says. `stats`, `values` and `closing` are optional; absent, they are omitted. */
export interface CareersContent {
  hero: { eyebrow?: string; title: string; lede?: string }
  stats?: { label: string; items: StatsBandItem[] }
  values?: { title: string; description?: string; items: FeatureGridItem[] }
  roles: { title: string }
  /**
   * The closing band. A site path in `action.href` goes through the chrome's link component;
   * `mailto:`, `tel:` and absolute URLs are plain anchors.
   */
  closing?: { title: string; description?: string; action: { label: string; href: string } }
}

export interface CareersPageProps {
  chrome: SiteChrome
  content: CareersContent
  teams: CareersTeam[]
  locations: CareersLocation[]
  jobs: CareersJob[]
  /** Where a role's row leads. */
  jobHref: (job: CareersJob) => string
  /**
   * Makes the filters controlled: the selects and the committed search show these values, and a
   * change only reaches `onFiltersChange`. The text being typed stays the page's own: a new `q`
   * equal to a search the page reported and the host has not caught up with yet is its echo and
   * leaves the box as typed, however late it arrives; any other new `q` (a link, a step back to an
   * earlier search) replaces the box's text and drops a search still waiting to be reported. A team
   * or location id that names none of `teams` or `locations` reads as "all".
   */
  filters?: CareersFilters
  /** Without `filters`, the page keeps its own filters, starting from these (read on mount only). */
  defaultFilters?: Partial<CareersFilters>
  /**
   * Called with all three filters each time a committed value changes: a select at once, the
   * search 300 ms after the last key (or on Enter), "Clear filters" once.
   */
  onFiltersChange?: (filters: CareersFilters) => void
  labels?: Partial<CareersLabels>
}

export interface CareersJobPageProps {
  chrome: SiteChrome
  job: CareersJob
  /** The role's team: the eyebrow over the title and the summary card's first fact. */
  team: CareersTeam
  /**
   * The openings page: the first crumb leads there, and so does the confirmation's "See all open
   * roles". It goes through the chrome's link component.
   */
  careersHref: string
  /** The first crumb's words; default "Careers". */
  careersLabel?: string
  /**
   * The "Questions?" line at the foot of the summary card; not drawn without it. A `mailto:`,
   * `tel:` or absolute URL is a plain anchor; any other href goes through the chrome's link
   * component.
   */
  contact?: { label: string; href: string }
  /** The apply card's heading and line, the confirmation's reply sentence and the privacy line. */
  apply: Pick<CareersApplyFormProps, 'title' | 'description' | 'reply' | 'privacy'>
  /** The apply form's send: resolve to show the confirmation, reject to keep everything. */
  onSubmit: CareersApplyFormProps['onSubmit']
  /** The page's own words (the summary card's). */
  labels?: Partial<CareersLabels>
  /** The apply form's words, handed to `CareersApplyForm` as they are. */
  applyLabels?: Partial<CareersApplyLabels>
}

export interface CareersApplyFormProps {
  /** The card's heading, an `h2` that names the form; gone once the confirmation replaces it. */
  title: string
  /** The line under the heading; gone with it. */
  description?: string
  /** The role's title, shown in the confirmation's summary. */
  role: string
  /**
   * Receives the trimmed values, the link with its scheme (or empty) and the chosen file. Resolve
   * to show the confirmation; reject to keep everything, the file included, and show the error's
   * message (or `labels.failed` when it has none).
   */
  onSubmit: (values: CareersApplyValues) => void | Promise<void>
  /** The confirmation's second sentence, with its full stop ("We reply within five days."). */
  reply: string
  /** A line at the start of the Send row, such as what is done with the application. */
  privacy?: ReactNode
  /** Where the confirmation's "See all open roles" leads. */
  rolesHref: string
  /** The host's link component for `rolesHref`; a plain anchor without one. */
  linkComponent?: LinkComponent
  labels?: Partial<CareersApplyLabels>
}
