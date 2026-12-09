import { formatCount } from '../../lib/format-count'

const roles = (n: number) => (n === 1 ? 'role' : 'roles')

/** The openings page's words. Where a number is inserted the label is a function. */
export const careersLabels = {
  /** The search box's placeholder and accessible name. */
  search: 'Search roles',
  /** The search box's clear control. */
  clearSearch: 'Clear search',
  /** The team select's accessible name (not drawn). */
  team: 'Team',
  allTeams: 'All teams',
  /** The location select's accessible name (not drawn). */
  location: 'Location',
  allLocations: 'All locations',
  clear: 'Clear filters',
  /** The hero's link to the roles: "See 8 open roles". */
  heroAction: (n: number) => `See ${formatCount(n)} open ${roles(n)}`,
  /** The count with nothing set: "8 open roles". */
  count: (n: number) => `${formatCount(n)} open ${roles(n)}`,
  /** The count with a filter set: "2 of 8 roles". */
  filteredCount: (shown: number, total: number) =>
    `${formatCount(shown)} of ${formatCount(total)} ${roles(total)}`,
  /** Beside a team's name: "3 roles". */
  teamCount: (n: number) => `${formatCount(n)} ${roles(n)}`,
  emptyTitle: 'No open roles match',
  emptyBody: 'Try another search, or clear the filters to see every open role.',
  /** In place of the filters and the list when the host passes no roles. */
  none: 'There are no open roles right now.',
}

export type CareersLabels = typeof careersLabels

/** The CV's rule as a refusal says it, after the colon. */
const CV_RULE = 'use one PDF or Word file up to 5 MB'

/**
 * The apply form's words. Where a value is inserted the label is a function. The validation
 * messages belong to `careersApplySchema` and are not here. (`where` is the location field's
 * label: `location` is the openings page's select.)
 */
export const careersApplyLabels = {
  name: 'Full name',
  email: 'Email',
  emailPlaceholder: 'you@example.com',
  where: 'Where are you based?',
  wherePlaceholder: 'City, country',
  link: 'Link (optional)',
  linkPlaceholder: 'GitHub, LinkedIn or a portfolio',
  cv: 'CV',
  /** The rule, in the zone and under a chosen file. */
  cvHint: 'One PDF or Word file, up to 5 MB',
  /** The zone's words from `md`, before `cvBrowse`. */
  cvDrop: 'Drop your CV here or',
  cvBrowse: 'browse',
  /** The zone's words below `md`. */
  cvChoose: 'Choose a file',
  /** The chosen file's control that opens the picker again. */
  cvReplace: 'Replace',
  /** Under the CV when a drop or a pick brought no usable file. */
  cvRefused: (names: string[]) =>
    names.length === 1
      ? `${names[0]} was not added: ${CV_RULE}.`
      : `${formatCount(names.length)} files were not added: ${CV_RULE}.`,
  note: 'Anything else? (optional)',
  notePlaceholder: 'Why this role, or what we should know',
  /** Under the note once it nears the limit: "1,843 of 2,000". */
  count: (length: number, max: number) => `${formatCount(length)} of ${formatCount(max)}`,
  send: 'Send application',
  /** The Send button's label while the host's `onSubmit` is pending. */
  sending: 'Sending',
  /** The alert when `onSubmit` rejects without a message of its own. */
  failed: 'We could not send your application. Try again.',
  sentTitle: 'Application sent',
  thanks: (firstName: string) => `Thanks, ${firstName}.`,
  writeTo: (email: string) => `We will write to ${email}.`,
  summaryRole: 'Role',
  summaryCv: 'CV',
  /** The confirmation's link back to the openings page. */
  allRoles: 'See all open roles',
}

export type CareersApplyLabels = typeof careersApplyLabels
