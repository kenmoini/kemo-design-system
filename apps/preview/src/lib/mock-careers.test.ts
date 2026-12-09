import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  careersDelayMs,
  careersJobs,
  careersLocations,
  careersTeams,
  mockApplySubmit,
} from './mock-careers'

const FAILED =
  'We could not send your application. Nothing was lost: try again, or write to careers@kemo.example.'

/** Where a send stands: still pending, or settled one way or the other. */
function track(send: Promise<void>) {
  const state: { status: 'pending' | 'resolved' | 'rejected'; error?: unknown } = {
    status: 'pending',
  }
  send.then(
    () => {
      state.status = 'resolved'
    },
    (error: unknown) => {
      state.status = 'rejected'
      state.error = error
    },
  )
  return state
}

describe('mockApplySubmit', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('waits 600 ms', () => {
    expect(careersDelayMs).toBe(600)
  })

  it('resolves after 600 ms and not before', async () => {
    const send = track(mockApplySubmit({ name: 'Priya Raman' }))
    await vi.advanceTimersByTimeAsync(599)
    expect(send.status).toBe('pending')
    await vi.advanceTimersByTimeAsync(1)
    expect(send.status).toBe('resolved')
  })

  it.each(['Priya Failsworth', 'FAIL', 'priya fail'])(
    'rejects with the sentence when the name is "%s", after the same wait',
    async (name) => {
      const send = track(mockApplySubmit({ name }))
      await vi.advanceTimersByTimeAsync(599)
      expect(send.status).toBe('pending')
      await vi.advanceTimersByTimeAsync(1)
      expect(send.status).toBe('rejected')
      expect(send.error).toBeInstanceOf(Error)
      expect((send.error as Error).message).toBe(FAILED)
    },
  )

  it('never reads the file', async () => {
    const values = { name: 'Priya Raman' }
    const read = vi.fn()
    Object.defineProperty(values, 'cv', { get: read, enumerable: true })
    const send = track(mockApplySubmit(values))
    await vi.advanceTimersByTimeAsync(600)
    expect(send.status).toBe('resolved')
    expect(read).not.toHaveBeenCalled()
  })
})

describe('the mock roles', () => {
  it('are the playback’s eight, each with a slug of its own', () => {
    expect(careersJobs).toHaveLength(8)
    expect(new Set(careersJobs.map((job) => job.slug)).size).toBe(careersJobs.length)
    expect(careersJobs[0]?.slug).toBe('senior-platform-engineer')
  })

  it('name a team and locations that exist, never the selects’ reserved "*"', () => {
    const teams = new Set(careersTeams.map((team) => team.id))
    const locations = new Set(careersLocations.map((location) => location.id))
    for (const job of careersJobs) {
      expect(teams.has(job.team), `${job.slug}'s team`).toBe(true)
      expect(job.locations.length, `${job.slug}'s locations`).toBeGreaterThan(0)
      for (const id of job.locations) {
        expect(locations.has(id), `${job.slug}'s location ${id}`).toBe(true)
      }
    }
    expect(teams.has('*') || locations.has('*')).toBe(false)
  })

  it('list every location for a role open anywhere', () => {
    const anywhere = careersJobs.filter((job) => job.location === 'Remote, anywhere')
    expect(anywhere.length).toBeGreaterThan(0)
    for (const job of anywhere) {
      expect([...job.locations].sort()).toEqual(careersLocations.map((l) => l.id).sort())
    }
  })

  it('each have the five sections, in order', () => {
    for (const job of careersJobs) {
      const headings = job.body.flatMap((block) => (block.type === 'heading' ? [block.text] : []))
      expect(headings, job.slug).toEqual([
        'The role',
        'What you will do',
        'What we look for',
        'How we hire',
        'What you get',
      ])
    }
  })
})
