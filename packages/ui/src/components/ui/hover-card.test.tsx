import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it } from 'vitest'
import { stubLayout } from '../../test/layout'
import * as HoverCard from './hover-card'

beforeEach(() => {
  stubLayout()
})

describe('HoverCard', () => {
  it('shows the card content when its trigger is hovered', async () => {
    const user = userEvent.setup()
    render(
      <HoverCard.Root openDelay={0} closeDelay={0}>
        <HoverCard.Trigger asChild>
          <a href="/profile">@kemo</a>
        </HoverCard.Trigger>
        <HoverCard.Positioner>
          <HoverCard.Content>Design system maintainer</HoverCard.Content>
        </HoverCard.Positioner>
      </HoverCard.Root>,
    )
    expect(screen.getByText('Design system maintainer')).not.toBeVisible()
    await user.hover(screen.getByRole('link', { name: '@kemo' }))
    expect(await screen.findByText('Design system maintainer')).toBeVisible()
  })
})
