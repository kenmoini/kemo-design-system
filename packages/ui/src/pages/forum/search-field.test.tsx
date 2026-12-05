import { render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { vocabulary } from './content'
import { SearchField } from './search-field'

const binding = { value: '', onChange: vi.fn(), onSubmit: vi.fn() }

describe('forum SearchField', () => {
  it('keeps the label as the visible placeholder where the vocabulary has none', () => {
    render(<SearchField variant="qa" label="Search questions" binding={binding} />)
    expect(screen.getByPlaceholderText('Search questions')).toBe(
      screen.getByRole('searchbox', { name: 'Search questions' }),
    )
  })

  it('uses the vocabulary placeholder without a label', () => {
    render(<SearchField variant="boards" binding={binding} />)
    expect(screen.getByRole('searchbox')).toHaveAttribute(
      'placeholder',
      vocabulary.boards.searchPlaceholder,
    )
  })
})
