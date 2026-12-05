import { describe, expect, it } from 'vitest'
import { parseColor, parseDate } from './index'

describe('Ark helpers re-exported from the root', () => {
  it('parseColor round-trips a hex color', () => {
    expect(parseColor('#7c3aed').toString('hex').toLowerCase()).toBe('#7c3aed')
  })

  it('parseDate reads an ISO date', () => {
    const date = parseDate('2026-12-05')
    expect([date.year, date.month, date.day]).toEqual([2026, 12, 5])
  })
})
