import { afterEach, describe, expect, it, vi } from 'vitest'
import { withBasePath } from './base-path'

describe('withBasePath', () => {
  afterEach(() => {
    vi.unstubAllEnvs()
  })

  it('returns the path unchanged when no base path is set', () => {
    vi.stubEnv('NEXT_PUBLIC_BASE_PATH', '')
    expect(withBasePath('/reference/slide-1.svg')).toBe('/reference/slide-1.svg')
  })

  it('returns the path unchanged when the variable is not set at all', () => {
    vi.stubEnv('NEXT_PUBLIC_BASE_PATH', undefined)
    expect(process.env.NEXT_PUBLIC_BASE_PATH).toBeUndefined()
    expect(withBasePath('/reference/slide-1.svg')).toBe('/reference/slide-1.svg')
  })

  it('prefixes the path with the base path', () => {
    vi.stubEnv('NEXT_PUBLIC_BASE_PATH', '/kemo-design-system')
    expect(withBasePath('/reference/slide-1.svg')).toBe('/kemo-design-system/reference/slide-1.svg')
  })
})
