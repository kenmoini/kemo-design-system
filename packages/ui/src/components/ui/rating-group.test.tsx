import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import * as RatingGroup from './rating-group'

describe('RatingGroup', () => {
  it('renders a radiogroup of five ratings', () => {
    render(
      <RatingGroup.Root count={5} defaultValue={3} aria-label="Rating">
        <RatingGroup.Control />
        <RatingGroup.HiddenInput />
      </RatingGroup.Root>,
    )
    expect(screen.getByRole('radiogroup')).toBeInTheDocument()
    expect(screen.getAllByRole('radio')).toHaveLength(5)
  })
})
