import { formatCount } from '../../lib/format-count'

const roles = (n: number) => (n === 1 ? 'role' : 'roles')

/**
 * The words of the openings page and of a role's page (the apply form's are `careersApplyLabels`).
 * Where a number is inserted the label is a function.
 */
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
  /** A role's page: the summary card's link down to the apply card. */
  applyAction: 'Apply for this role',
  /** A role's page: the summary card's accessible name. */
  summary: 'About this role',
  factTeam: 'Team',
  factLocation: 'Location',
  factType: 'Type',
  factPay: 'Pay band',
  factPosted: 'Posted',
  /** A role's page: before the contact address at the foot of the summary card. */
  questions: 'Questions?',
}

export type CareersLabels = typeof careersLabels

/** The CV's rule as a refusal says it, after the colon. */
const CV_RULE = 'use one PDF or Word file up to 5 MB'

/**
 * The apply form's words. Where a value is inserted the label is a function. The validation
 * messages belong to `careersApplySchema` and are not here.
 */
export const careersApplyLabels = {
  name: 'Full name',
  email: 'Email',
  emailPlaceholder: 'you@example.com',
  location: 'Where are you based?',
  locationPlaceholder: 'City, country',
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
  /** The chosen file's remove control: "Remove priya-raman-cv.pdf". */
  cvRemove: (name: string) => `Remove ${name}`,
  /** Said, not drawn: the zone's description starts with it (the CV is required). */
  cvRequired: 'Required',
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
