import { render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it } from 'vitest'
import { stubLayout } from '../../test/layout'
import * as Splitter from './splitter'

beforeEach(() => {
  stubLayout()
})

describe('Splitter', () => {
  it('renders two panels with a separator between them', () => {
    render(
      <Splitter.Root panels={[{ id: 'a' }, { id: 'b' }]}>
        <Splitter.Panel id="a">Left</Splitter.Panel>
        <Splitter.ResizeTrigger id="a:b" aria-label="Resize panels" />
        <Splitter.Panel id="b">Right</Splitter.Panel>
      </Splitter.Root>,
    )
    expect(screen.getByText('Left')).toBeInTheDocument()
    expect(screen.getByText('Right')).toBeInTheDocument()
    expect(screen.getAllByRole('separator')).toHaveLength(1)
  })
})
