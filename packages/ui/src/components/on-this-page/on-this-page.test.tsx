import { render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { OnThisPage, type OnThisPageItem } from './on-this-page'

const items: OnThisPageItem[] = [
  { id: 'intro', text: 'Intro', level: 2 },
  { id: 'detail', text: 'Detail', level: 3, suffix: '(4)' },
]

describe('OnThisPage', () => {
  it('lists the sections as in-page links under a heading', () => {
    render(<OnThisPage items={items} />)
    const nav = screen.getByRole('navigation', { name: 'On this page' })
    expect(within(nav).getByRole('heading', { name: 'On this page' })).toBeInTheDocument()
    expect(within(nav).getByRole('link', { name: 'Intro' })).toHaveAttribute('href', '#intro')
    expect(within(nav).getByRole('link', { name: /Detail/ })).toHaveAttribute('href', '#detail')
  })

  it('indents a level-3 item deeper than a level-2 item', () => {
    render(<OnThisPage items={items} />)
    const shallow = screen.getByRole('link', { name: 'Intro' })
    const deep = screen.getByRole('link', { name: /Detail/ })
    expect(deep.className).not.toBe(shallow.className)
    expect(deep.className).toContain('pl_6')
    expect(shallow.className).toContain('pl_3')
  })

  it('renders the suffix after the label', () => {
    render(<OnThisPage items={items} />)
    const link = screen.getByRole('link', { name: /Detail/ })
    expect(link).toHaveTextContent('Detail (4)')
    expect(screen.getByText('(4)')).toBeInTheDocument()
  })
})
