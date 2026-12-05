import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { ComponentProps } from 'react'
import { expect, test, vi } from 'vitest'
import { ActionButton, LinkButton } from './index'

function HostAnchor({ href, ...rest }: ComponentProps<'a'> & { href: string }) {
  return <a data-host="yes" href={href} {...rest} />
}

test('LinkButton renders a link with the href and no nested button', () => {
  const { container } = render(<LinkButton href="/x">Open</LinkButton>)
  expect(screen.getByRole('link', { name: 'Open' })).toHaveAttribute('href', '/x')
  expect(container.querySelector('button')).toBeNull()
})

test('LinkButton hands the href to a host link component', () => {
  render(
    <LinkButton href="/x" linkComponent={HostAnchor}>
      Open
    </LinkButton>,
  )
  const link = screen.getByRole('link', { name: 'Open' })
  expect(link).toHaveAttribute('data-host', 'yes')
  expect(link).toHaveAttribute('href', '/x')
})

test('LinkButton passes button variants to the anchor classes', () => {
  render(<LinkButton href="/x">Plain</LinkButton>)
  const plain = screen.getByRole('link', { name: 'Plain' })
  expect(plain).toHaveClass('button', 'button--variant_solid')
  render(
    <LinkButton href="/y" variant="outline" size="sm">
      Outlined
    </LinkButton>,
  )
  const outlined = screen.getByRole('link', { name: 'Outlined' })
  expect(outlined).toHaveClass('button--variant_outline', 'button--size_sm')
  expect(outlined).not.toHaveClass('button--variant_solid')
})

test('LinkButton forwards target, rel and download to the anchor', () => {
  render(
    <LinkButton href="/x" target="_blank" rel="noreferrer" download="x.txt">
      Open
    </LinkButton>,
  )
  const link = screen.getByRole('link', { name: 'Open' })
  expect(link).toHaveAttribute('target', '_blank')
  expect(link).toHaveAttribute('rel', 'noreferrer')
  expect(link).toHaveAttribute('download', 'x.txt')
})

test('LinkButton takes no button-only props', () => {
  render(
    <LinkButton
      href="/x"
      // @ts-expect-error `loading` is a button prop: a link cannot load
      loading
    >
      Open
    </LinkButton>,
  )
  expect(screen.getByRole('link', { name: 'Open' })).toBeInTheDocument()
})

test('ActionButton with an href renders a link', () => {
  render(<ActionButton action={{ label: 'Go', href: '/x' }} />)
  expect(screen.getByRole('link', { name: 'Go' })).toHaveAttribute('href', '/x')
})

test('ActionButton hands the href to a host link component on its link branch', () => {
  render(<ActionButton action={{ label: 'Go', href: '/x' }} linkComponent={HostAnchor} />)
  const link = screen.getByRole('link', { name: 'Go' })
  expect(link).toHaveAttribute('data-host', 'yes')
  expect(link).toHaveAttribute('href', '/x')
})

test('ActionButton forwards the anchor props on its link branch only', () => {
  const { unmount } = render(
    <ActionButton action={{ label: 'Go', href: '/x' }} target="_blank" rel="noreferrer" />,
  )
  const link = screen.getByRole('link', { name: 'Go' })
  expect(link).toHaveAttribute('target', '_blank')
  expect(link).toHaveAttribute('rel', 'noreferrer')
  unmount()
  render(<ActionButton action={{ label: 'Go' }} target="_blank" rel="noreferrer" />)
  const button = screen.getByRole('button', { name: 'Go' })
  expect(button).not.toHaveAttribute('target')
  expect(button).not.toHaveAttribute('rel')
})

test('ActionButton keeps disabled for its button branch', () => {
  render(<ActionButton action={{ label: 'Go', onSelect: () => {} }} disabled />)
  expect(screen.getByRole('button', { name: 'Go' })).toBeDisabled()
})

test('ActionButton with onSelect renders a button that calls it once', async () => {
  const onSelect = vi.fn()
  render(<ActionButton action={{ label: 'Go', onSelect }} />)
  await userEvent.click(screen.getByRole('button', { name: 'Go' }))
  expect(onSelect).toHaveBeenCalledTimes(1)
})

test('ActionButton with neither renders an inert button without an href', () => {
  const { container } = render(<ActionButton action={{ label: 'Go' }} />)
  expect(screen.getByRole('button', { name: 'Go' })).toBeInTheDocument()
  expect(container.querySelector('[href]')).toBeNull()
})
