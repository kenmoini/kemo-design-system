import { describe, expect, it } from 'vitest'
import type { BlogPost } from './blog-types'
import { coverPreset } from './cover-preset'

function post(slug: string, extra: Partial<BlogPost> = {}): BlogPost {
  return {
    slug,
    title: slug,
    summary: `${slug} summary`,
    topic: { id: 'ops', label: 'OPS' },
    author: { id: 'a', name: 'Ada' },
    publishedAt: '2026-11-11T09:00:00Z',
    readingMinutes: 4,
    body: [],
    ...extra,
  }
}

describe('coverPreset', () => {
  it('keeps an explicit preset and derives a stable one from the slug', () => {
    expect(coverPreset(post('x', { cover: { preset: 5 } }))).toBe(5)
    const derived = post('a')
    expect(coverPreset(derived)).toBe(coverPreset(derived))
    const image = post('y', { cover: { src: '/x.png', alt: 'x' } })
    for (const p of [derived, post('b'), post('c'), post('d'), image]) {
      expect([1, 2, 3, 4, 5, 6]).toContain(coverPreset(p))
    }
  })
})
