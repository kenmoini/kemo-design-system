import { describe, expect, it } from 'vitest'
import { withoutTrailingSlash } from './current-path'

describe('withoutTrailingSlash', () => {
  it.each([
    ['/', '/'],
    ['/a/', '/a'],
    ['/a', '/a'],
    ['/a/b/', '/a/b'],
  ])('%s becomes %s', (pathname, expected) => {
    expect(withoutTrailingSlash(pathname)).toBe(expected)
  })
})
