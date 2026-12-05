import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { ListStatus, type ListStatusProps } from './list-status'

function status(props: ListStatusProps) {
  render(<ListStatus {...props} />)
  return screen.getByRole('status')
}

describe('ListStatus', () => {
  it('is empty for null but stays mounted', () => {
    expect(status({ count: null, noun: 'jobs' })).toHaveTextContent(/^$/)
  })
  it('says none yet for zero', () => {
    expect(status({ count: 0, noun: 'jobs' })).toHaveTextContent('No jobs yet')
  })
  it('uses the empty text when given', () => {
    expect(status({ count: 0, noun: 'results', empty: 'No results' })).toHaveTextContent(
      /^No results$/,
    )
  })
  it('singularises one', () => {
    expect(status({ count: 1, noun: 'jobs' })).toHaveTextContent(/^1 job$/)
  })
  it('takes an explicit singular', () => {
    expect(status({ count: 1, noun: 'people', singular: 'person' })).toHaveTextContent(/^1 person$/)
  })
  it('groups thousands', () => {
    expect(status({ count: 1234, noun: 'jobs' })).toHaveTextContent(/^1,234 jobs$/)
  })
})
