import { render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { Button, Text } from '../ui'
import { FormConfirmation } from './form-confirmation'

describe('FormConfirmation', () => {
  it('focuses its title, an h2 by default with no ring', () => {
    render(<FormConfirmation title="Message sent" />)
    const heading = screen.getByRole('heading', { level: 2, name: 'Message sent' })
    expect(heading).toHaveFocus()
    expect(heading).toHaveAttribute('tabindex', '-1')
  })

  it.each([3, 4] as const)('draws the title as an h%i on request, and focuses it', (level) => {
    render(<FormConfirmation title="Sent" headingLevel={level} />)
    const heading = screen.getByRole('heading', { level, name: 'Sent' })
    expect(heading).toHaveFocus()
    expect(heading.tagName).toBe(`H${level}`)
  })

  it("keeps the title's text style at every level", () => {
    const classes = ([2, 3, 4] as const).map((level) => {
      const { unmount } = render(<FormConfirmation title="Sent" headingLevel={level} />)
      const value = screen.getByRole('heading').className
      unmount()
      return value
    })
    expect(new Set(classes).size).toBe(1)
  })

  it('puts only its children in the status region', () => {
    render(
      <FormConfirmation
        title="Sent"
        summary={[{ label: 'Role', value: 'Engineer' }]}
        action={<Button>Again</Button>}
      >
        <Text>First.</Text>
        <Text>Second.</Text>
      </FormConfirmation>,
    )
    const status = screen.getByRole('status')
    expect(Array.from(status.children, (line) => line.textContent)).toEqual(['First.', 'Second.'])
    expect(status).not.toContainElement(screen.getByRole('heading'))
    expect(within(status).queryByRole('button')).not.toBeInTheDocument()
    expect(within(status).queryByRole('term')).not.toBeInTheDocument()
  })

  it('lists the summary as terms and values, nodes included', () => {
    render(
      <FormConfirmation
        title="Sent"
        summary={[
          { label: 'Role', value: 'Engineer' },
          { label: 'Resume', value: <a href="/cv">cv.pdf</a> },
        ]}
      />,
    )
    expect(screen.getAllByRole('term').map((t) => t.textContent)).toEqual(['Role', 'Resume'])
    expect(screen.getAllByRole('definition').map((d) => d.textContent)).toEqual([
      'Engineer',
      'cv.pdf',
    ])
    expect(screen.getByRole('link', { name: 'cv.pdf' })).toBeInTheDocument()
  })

  it('draws two rows that share a label, each with its own value', () => {
    // A key from the label alone would collide here, and React's duplicate-key warning would fail
    // the test through the shared setup.
    render(
      <FormConfirmation
        title="Sent"
        summary={[
          { label: 'File', value: 'cv.pdf' },
          { label: 'File', value: 'letter.pdf' },
        ]}
      />,
    )
    expect(screen.getAllByRole('term').map((t) => t.textContent)).toEqual(['File', 'File'])
    expect(screen.getAllByRole('definition').map((d) => d.textContent)).toEqual([
      'cv.pdf',
      'letter.pdf',
    ])
  })

  it.each([
    ['absent', undefined],
    ['empty', []],
  ])('draws no list when the summary is %s', (_, summary) => {
    const { container } = render(<FormConfirmation title="Sent" summary={summary} />)
    expect(container.querySelector('dl')).toBeNull()
    expect(screen.queryByRole('term')).not.toBeInTheDocument()
  })

  it('renders the action, with or without a summary', () => {
    const { rerender } = render(
      <FormConfirmation
        title="Sent"
        summary={[{ label: 'A', value: 'b' }]}
        action={<Button>Again</Button>}
      />,
    )
    expect(screen.getByRole('button', { name: 'Again' })).toBeInTheDocument()
    rerender(<FormConfirmation title="Sent" action={<Button>Again</Button>} />)
    expect(screen.getByRole('button', { name: 'Again' })).toBeInTheDocument()
  })
})
