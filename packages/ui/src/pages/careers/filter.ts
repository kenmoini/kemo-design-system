import type { CareersFilters, CareersJob, CareersLocation, CareersTeam } from './types'

/**
 * `filters` with a team id that names none of `teams`, or a location id that names none of
 * `locations` (when given), read as "all" (the empty string). Private to the family: the page shows
 * and reports its filters through it.
 */
export function knownCareersFilters(
  filters: CareersFilters,
  teams: CareersTeam[],
  locations?: CareersLocation[],
): CareersFilters {
  const team = teams.some((t) => t.id === filters.team) ? filters.team : ''
  const location =
    locations === undefined || locations.some((l) => l.id === filters.location)
      ? filters.location
      : ''
  return { q: filters.q, team, location }
}

/**
 * The roles `filters` let through, in the order given. A role is listed only when its `team` names
 * one of `teams`, the group it is drawn in. The search matches a role's title or its team's label,
 * ignoring case and outer spaces; the team filter matches the role's team, and the location filter
 * one of its `locations` (a role open anywhere lists them all). An empty value is "all", and so is
 * a team id that names none of `teams` or, when `locations` is given, a location id that names none
 * of them; without `locations` the location id is matched as given.
 */
export function filterCareersJobs(
  jobs: CareersJob[],
  teams: CareersTeam[],
  filters: CareersFilters,
  locations?: CareersLocation[],
): CareersJob[] {
  const { team, location } = knownCareersFilters(filters, teams, locations)
  const teamLabels = new Map(teams.map((t) => [t.id, t.label.toLowerCase()]))
  const q = filters.q.trim().toLowerCase()
  return jobs.filter((job) => {
    const teamLabel = teamLabels.get(job.team)
    if (teamLabel === undefined) return false
    if (team && job.team !== team) return false
    if (location && !job.locations.includes(location)) return false
    return !q || job.title.toLowerCase().includes(q) || teamLabel.includes(q)
  })
}
