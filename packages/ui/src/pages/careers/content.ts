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
