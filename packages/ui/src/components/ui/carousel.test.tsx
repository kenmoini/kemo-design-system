import { render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it } from 'vitest'
import { stubLayout } from '../../test/layout'
import * as Carousel from './carousel'

beforeEach(() => {
  stubLayout()
})

describe('Carousel', () => {
  it('renders a region with Previous and Next slide buttons', () => {
    render(
      <Carousel.Root slideCount={2}>
        <Carousel.Control>
          <Carousel.PrevTrigger>Previous</Carousel.PrevTrigger>
          <Carousel.NextTrigger>Next</Carousel.NextTrigger>
        </Carousel.Control>
        <Carousel.ItemGroup>
          <Carousel.Item index={0}>One</Carousel.Item>
          <Carousel.Item index={1}>Two</Carousel.Item>
        </Carousel.ItemGroup>
      </Carousel.Root>,
    )
    expect(screen.getByRole('region')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Previous slide' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Next slide' })).toBeInTheDocument()
  })
})
