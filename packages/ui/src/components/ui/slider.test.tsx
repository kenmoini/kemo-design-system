import { render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it } from 'vitest'
import { stubLayout } from '../../test/layout'
import * as Slider from './slider'

beforeEach(() => {
  stubLayout()
})

describe('Slider', () => {
  it('renders a slider carrying its value', () => {
    render(
      <Slider.Root defaultValue={[40]} aria-label={['Volume']}>
        <Slider.Control>
          <Slider.Track>
            <Slider.Range />
          </Slider.Track>
          <Slider.Thumbs />
        </Slider.Control>
      </Slider.Root>,
    )
    // Zag keeps the thumb `visibility: hidden` until it has measured it, which jsdom cannot do.
    const thumb = screen.getByRole('slider', { hidden: true })
    expect(thumb).toHaveAttribute('aria-valuenow', '40')
  })

  it('forwards orientation to Ark', () => {
    const { container } = render(
      <Slider.Root defaultValue={[40]} orientation="vertical" aria-label={['Volume']}>
        <Slider.Control>
          <Slider.Track>
            <Slider.Range />
          </Slider.Track>
          <Slider.Thumbs />
        </Slider.Control>
      </Slider.Root>,
    )
    expect(container.querySelector('[data-scope="slider"][data-part="root"]')).toHaveAttribute(
      'data-orientation',
      'vertical',
    )
  })
})
