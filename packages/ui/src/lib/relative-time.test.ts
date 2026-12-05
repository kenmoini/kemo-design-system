import { describe, expect, it } from 'vitest'
import { absoluteTime, relativeTime } from './relative-time'

const NOW = '2026-11-12T12:00:00Z'
const ago = (ms: number) => new Date(Date.parse(NOW) - ms).toISOString()
const MIN = 60_000
const HOUR = 60 * MIN
const DAY = 24 * HOUR

describe('relativeTime', () => {
  it.each([
    [30 * 1000, 'just now'],
    [MIN, '1 min ago'],
    [14 * MIN, '14 min ago'],
    [59 * MIN + 59_000, '59 min ago'],
    [HOUR, '1 h ago'],
    [2 * HOUR, '2 h ago'],
    [23 * HOUR + 59 * MIN, '23 h ago'],
    [24 * HOUR, 'yesterday'],
    [30 * HOUR, 'yesterday'],
    [48 * HOUR, '2 days ago'],
    [3 * DAY, '3 days ago'],
    [29 * DAY + 23 * HOUR, '29 days ago'],
  ])('says %i ms as "%s"', (delta, label) => {
    expect(relativeTime(ago(delta), NOW)).toBe(label)
  })

  it('falls back to the date from 30 days on', () => {
    expect(relativeTime(ago(31 * DAY), NOW)).toBe('12 Oct 2026')
    expect(relativeTime('2026-10-13T12:00:00Z', NOW)).toBe('13 Oct 2026')
  })

  it('treats a future time as just now', () => {
    expect(relativeTime('2026-11-13T12:00:00Z', NOW)).toBe('just now')
  })
})

describe('absoluteTime', () => {
  it('writes an absolute UTC time', () => {
    expect(absoluteTime('2026-11-11T14:02:00Z')).toBe('11 Nov 2026, 14:02 UTC')
    expect(absoluteTime('2026-11-11T04:05:00Z')).toBe('11 Nov 2026, 04:05 UTC')
  })
})
