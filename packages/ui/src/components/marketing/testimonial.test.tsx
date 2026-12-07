import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { Testimonial } from './testimonial'

describe('Testimonial', () => {
  it('is a figure with a blockquote and a figcaption naming the person', () => {
    const { container } = render(
      <Testimonial
        quote="Nobody was paged."
        name="Amara Osei"
        role="Head of Platform, Northwind"
        avatar={<span data-testid="av">AO</span>}
      />,
    )
    const figure = container.querySelector('figure')!
    expect(figure.querySelector('blockquote')).toHaveTextContent('Nobody was paged.')
    const caption = figure.querySelector('figcaption')!
    expect(caption).toHaveTextContent('Amara Osei')
    expect(caption).toHaveTextContent('Head of Platform, Northwind')
    expect(caption).toContainElement(screen.getByTestId('av'))
  })

  it('sets the role in fg.muted', () => {
    render(<Testimonial quote="Good." name="Sam" role="Head of Platform" />)
    expect(screen.getByText('Head of Platform')).toHaveClass('c_fg.muted')
  })

  it('works without a role or an avatar', () => {
    const { container } = render(<Testimonial quote="Good." name="Sam" />)
    expect(container.querySelector('figcaption')).toHaveTextContent('Sam')
  })
})
