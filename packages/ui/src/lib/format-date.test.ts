import { describe, expect, it } from 'vitest'
import { formatDate, formatDay, formatShortDate } from './format-date'

describe('date formatters', () => {
  it('formats dates in UTC', () => {
    expect(formatDate('2026-11-11T09:00:00Z')).toBe('11 Nov 2026')
    expect(formatShortDate('2026-11-04T23:30:00-05:00')).toBe('05 Nov')
    expect(formatDay('2026-11-11T09:00:00Z')).toEqual({ day: '11', weekday: 'Wed' })
  })

  it('uses a three-letter abbreviation for September', () => {
    expect(formatDate('2026-09-02T09:00:00Z')).toBe('02 Sep 2026')
  })
})
