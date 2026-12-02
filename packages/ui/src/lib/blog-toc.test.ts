import { describe, expect, it } from 'vitest'
import { tocOf } from './blog-toc'

describe('tocOf', () => {
  it('builds a table of contents with unique ids', () => {
    expect(
      tocOf([
        { type: 'heading', level: 2, text: 'Results' },
        { type: 'paragraph', content: 'x' },
        { type: 'heading', level: 3, text: 'Results' },
        { type: 'heading', level: 2, text: 'Next', id: 'what-next' },
      ]),
    ).toEqual([
      { id: 'section-results', text: 'Results', level: 2 },
      { id: 'section-results-2', text: 'Results', level: 3 },
      { id: 'what-next', text: 'Next', level: 2 },
    ])
  })

  it('does not collide with the comments section when a heading is titled Comments', () => {
    const ids = tocOf([{ type: 'heading', level: 2, text: 'Comments' }]).map((t) => t.id)
    expect(ids).toEqual(['section-comments'])
    expect(ids).not.toContain('comments')
  })

  it('keeps an explicit id verbatim, so it cannot clash with a generated -2 id', () => {
    const ids = tocOf([
      { type: 'heading', level: 2, text: 'Results' },
      { type: 'heading', level: 2, text: 'Results again', id: 'section-results-2' },
      { type: 'heading', level: 3, text: 'Results' },
    ]).map((t) => t.id)
    expect(ids).toEqual(['section-results', 'section-results-2', 'section-results-3'])
    expect(new Set(ids).size).toBe(ids.length)
  })
})
