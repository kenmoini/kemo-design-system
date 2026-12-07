import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { MediaSplit } from './media-split'

describe('MediaSplit', () => {
  it('is a section with the id, focusable by script, holding an eyebrow, an h2, the text and the media', () => {
    const { container } = render(
      <MediaSplit id="story" eyebrow="Our story" title="Why Kemo" media={<figure>cover</figure>}>
        <p>First paragraph</p>
      </MediaSplit>,
    )
    const section = container.querySelector('section')!
    expect(section).toHaveAttribute('id', 'story')
    expect(section).toHaveAttribute('tabindex', '-1')
    expect(screen.getByRole('heading', { level: 2, name: 'Why Kemo' })).toBeInTheDocument()
    expect(screen.getByText('Our story')).toBeInTheDocument()
    expect(screen.getByText('First paragraph')).toBeInTheDocument()
    expect(screen.getByText('cover')).toBeInTheDocument()
  })

  it('puts the text before the media in the source whether or not it is reversed', () => {
    for (const reverse of [false, true]) {
      const { container, unmount } = render(
        <MediaSplit title="T" reverse={reverse} media={<i data-testid="m" />}>
          <p data-testid="t">text</p>
        </MediaSplit>,
      )
      const t = screen.getByTestId('t')
      const m = screen.getByTestId('m')
      expect(t.compareDocumentPosition(m) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
      expect(container.querySelectorAll('h2')).toHaveLength(1)
      unmount()
    }
  })
})
