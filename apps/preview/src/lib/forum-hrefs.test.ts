import { describe, expect, it } from 'vitest'
import { forumIndexHref, forumTopicHref } from './forum-hrefs'

describe('forum hrefs', () => {
  it('gives a seeded topic its own page', () => {
    expect(forumTopicHref('boards', 'schema-browser-crd')).toBe(
      '/forum/boards/t/schema-browser-crd',
    )
  })

  it('sends a topic created in the visit to the placeholder page, slug in the query', () => {
    expect(forumTopicHref('qa', 'my-new-topic-1')).toBe('/forum/qa/t?slug=my-new-topic-1')
    expect(forumTopicHref('boards', 'a b&c')).toBe('/forum/boards/t?slug=a+b%26c')
  })

  it('names the front page of a variation', () => {
    expect(forumIndexHref('discussions')).toBe('/forum/discussions')
  })
})
