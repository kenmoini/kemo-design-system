import { describe, expect, it } from 'vitest'
import { filterCareersJobs } from './filter'
import { testJobs, testLocations, testTeams } from './test-content'
import type { CareersFilters, CareersJob } from './types'

const none: CareersFilters = { q: '', team: '', location: '' }
const titles = (jobs: CareersJob[]) => jobs.map((job) => job.title)
const run = (filters: Partial<CareersFilters>, jobs = testJobs) =>
  titles(filterCareersJobs(jobs, testTeams, { ...none, ...filters }, testLocations))

describe('filterCareersJobs', () => {
  it('lets every role through, in the order given, with nothing set', () => {
    expect(run({})).toEqual(titles(testJobs))
    const reversed = [...testJobs].reverse()
    expect(run({}, reversed)).toEqual(titles(reversed))
  })

  it('a team alone keeps that team’s roles', () => {
    expect(run({ team: 'engineering' })).toEqual([
      'Senior Platform Engineer',
      'Staff Engineer, Deploy Pipeline',
      'Site Reliability Engineer',
    ])
    expect(run({ team: 'operations' })).toEqual(['People Operations Lead'])
  })

  it('a location alone keeps the roles open there, a role open anywhere under each', () => {
    expect(run({ location: 'europe' })).toEqual([
      'Senior Platform Engineer',
      'Staff Engineer, Deploy Pipeline',
      'Product Designer',
      'Technical Writer',
      'Product Manager',
      'People Operations Lead',
    ])
    expect(run({ location: 'africa' })).toEqual([
      'Staff Engineer, Deploy Pipeline',
      'Product Designer',
      'Brand Designer',
      'Technical Writer',
    ])
    expect(run({ location: 'asia-pacific' })).toEqual([
      'Staff Engineer, Deploy Pipeline',
      'Site Reliability Engineer',
      'Technical Writer',
    ])
  })

  it('a search matches a title, ignoring case and outer spaces', () => {
    expect(run({ q: 'writer' })).toEqual(['Technical Writer'])
    expect(run({ q: '  WRITER  ' })).toEqual(['Technical Writer'])
    expect(run({ q: 'Reliab' })).toEqual(['Site Reliability Engineer'])
  })

  it('a search matches a team’s label as well as a title', () => {
    // No title holds "engineering": the three come through their team.
    expect(run({ q: 'Engineering' })).toEqual([
      'Senior Platform Engineer',
      'Staff Engineer, Deploy Pipeline',
      'Site Reliability Engineer',
    ])
    // "Product Designer" by its title, the Product team's two roles by their team.
    expect(run({ q: 'product' })).toEqual([
      'Product Designer',
      'Technical Writer',
      'Product Manager',
    ])
  })

  it('a search of spaces only is no search', () => {
    expect(run({ q: '   ' })).toEqual(titles(testJobs))
  })

  it('the three filters together', () => {
    expect(run({ team: 'engineering', location: 'europe' })).toEqual([
      'Senior Platform Engineer',
      'Staff Engineer, Deploy Pipeline',
    ])
    expect(run({ q: 'staff', team: 'engineering', location: 'europe' })).toEqual([
      'Staff Engineer, Deploy Pipeline',
    ])
    expect(run({ q: 'designer', team: 'design', location: 'africa' })).toEqual([
      'Product Designer',
      'Brand Designer',
    ])
  })

  it('returns nothing when nothing matches', () => {
    expect(run({ q: 'sales', location: 'africa' })).toEqual([])
    expect(run({ team: 'operations', location: 'asia-pacific' })).toEqual([])
  })

  it('reads a team id that names no team as all', () => {
    expect(run({ team: 'sales' })).toEqual(titles(testJobs))
    expect(run({ team: 'sales', location: 'asia-pacific' })).toEqual(
      run({ location: 'asia-pacific' }),
    )
  })

  it('reads a location id that names no location as all', () => {
    expect(run({ location: 'mars' })).toEqual(titles(testJobs))
    expect(run({ location: 'mars', team: 'design' })).toEqual(run({ team: 'design' }))
  })

  it('without the locations, matches the location id as given', () => {
    const filter = (location: string) =>
      titles(filterCareersJobs(testJobs, testTeams, { ...none, location }))
    expect(filter('asia-pacific')).toEqual(run({ location: 'asia-pacific' }))
    expect(filter('mars')).toEqual([])
  })

  it('leaves out a role whose team names no team, with or without filters', () => {
    const stray: CareersJob = { ...testJobs[0]!, slug: 'stray', title: 'Stray Role', team: 'sales' }
    const jobs = [stray, ...testJobs]
    expect(run({}, jobs)).toEqual(titles(testJobs))
    expect(run({ q: 'stray' }, jobs)).toEqual([])
    expect(run({ location: 'europe' }, jobs)).not.toContain('Stray Role')
  })

  it('does not change the list it is given', () => {
    const jobs = [...testJobs]
    filterCareersJobs(jobs, testTeams, { q: 'writer', team: 'product', location: 'europe' })
    expect(jobs).toEqual(testJobs)
  })
})
