import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { UserAvatar } from './user-avatar'

describe('UserAvatar', () => {
  it('renders the picture with the name as its alt text', () => {
    const { container } = render(
      <UserAvatar user={{ name: 'Ada Lovelace', avatarSrc: '/ada.png' }} size="sm" />,
    )
    const img = container.querySelector('img')
    expect(img).toHaveAttribute('src', '/ada.png')
    expect(img).toHaveAttribute('alt', 'Ada Lovelace')
  })

  it('renders the initials fallback and no picture without avatarSrc', () => {
    const { container } = render(<UserAvatar user={{ name: 'Ada Lovelace' }} size="sm" />)
    expect(container.querySelector('img')).toBeNull()
    expect(screen.getByText('AL')).toBeInTheDocument()
  })

  it.each(['xs', 'sm', 'md'] as const)('applies the %s size to the root', (size) => {
    const { container } = render(<UserAvatar user={{ name: 'Ada Lovelace' }} size={size} />)
    expect(container.firstElementChild).toHaveClass('avatar__root', `avatar__root--size_${size}`)
  })
})
