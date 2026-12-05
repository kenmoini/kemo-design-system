import { describe, expect, it } from 'vitest'
import { formatCount } from './format-count'

describe('formatCount', () => {
  it('groups thousands', () => {
    expect(formatCount(3902)).toBe('3,902')
    expect(formatCount(7)).toBe('7')
  })
})
