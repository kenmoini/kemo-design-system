import { render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { LogoCloud } from './logo-cloud'

describe('LogoCloud', () => {
  it('is a list named by the visible label, with a wordmark or an image per logo', () => {
    render(
      <LogoCloud
        label="Trusted by"
        logos={[{ name: 'Northwind' }, { name: 'Halcyon', src: '/halcyon.svg' }]}
      />,
    )
    const list = screen.getByRole('list', { name: 'Trusted by' })
    expect(within(list).getAllByRole('listitem')).toHaveLength(2)
    expect(within(list).getByText('Northwind')).toBeInTheDocument()
    expect(within(list).getByRole('img', { name: 'Halcyon' })).toHaveAttribute(
      'src',
      '/halcyon.svg',
    )
    expect(within(list).queryByText('Halcyon')).not.toBeInTheDocument()
  })

  it('draws a text wordmark in the readable muted colour', () => {
    render(<LogoCloud label="Trusted by" logos={[{ name: 'Northwind' }]} />)
    const wordmark = screen.getByText('Northwind')
    expect(wordmark).toHaveClass('c_fg.muted')
    expect(wordmark).not.toHaveClass('c_gray.8')
  })

  it('renders nothing for an empty list', () => {
    const { container } = render(<LogoCloud label="Trusted by" logos={[]} />)
    expect(container).toBeEmptyDOMElement()
  })

  it('survives duplicate names and sets row and column gaps', () => {
    render(<LogoCloud label="L" logos={[{ name: 'A' }, { name: 'A' }]} />)
    const list = screen.getByRole('list', { name: 'L' })
    expect(list.className).toContain('rg_4')
    expect(list.className).toContain('cg_3')
  })

  it('keeps its list role in Safari and wraps its row from md', () => {
    render(<LogoCloud label="L" logos={[{ name: 'A' }, { name: 'B' }]} />)
    const list = screen.getByRole('list', { name: 'L' })
    // A list-style-none list outside a `nav` loses its semantics in Safari without the role.
    expect(list).toHaveAttribute('role', 'list')
    // Many or long names wrap to a second row instead of overflowing the section.
    expect(list).toHaveClass('md:d_flex', 'md:flex-wrap_wrap')
  })
})
