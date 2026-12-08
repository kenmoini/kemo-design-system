import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { FaqAccordion } from './faq-accordion'

const items = [
  { question: 'How do I reset my password?', answer: 'Use the reset link.' },
  { question: 'Where are my invoices?', answer: 'Under billing.' },
  {
    question: 'Can I add a teammate?',
    answer: (
      <p>
        Yes, <a href="/team">invite them</a>.
      </p>
    ),
  },
]

const trigger = (name: string) => screen.getByRole('button', { name })

describe('FaqAccordion', () => {
  it('is a button per question, each inside a level 3 heading', () => {
    render(<FaqAccordion items={items} />)
    expect(screen.getAllByRole('button')).toHaveLength(3)
    expect(screen.getAllByRole('heading', { level: 3 })).toHaveLength(3)
    expect(screen.getByRole('heading', { level: 3, name: /reset my password/ })).toContainElement(
      trigger('How do I reset my password?'),
    )
  })

  it('opens the first answer by default and leaves the others closed', () => {
    render(<FaqAccordion items={items} />)
    expect(trigger('How do I reset my password?')).toHaveAttribute('aria-expanded', 'true')
    expect(trigger('Where are my invoices?')).toHaveAttribute('aria-expanded', 'false')
    expect(trigger('Can I add a teammate?')).toHaveAttribute('aria-expanded', 'false')
    expect(screen.getByText('Use the reset link.')).toBeVisible()
  })

  it('opens the item at defaultOpen, none for null, a negative index or one past the end', () => {
    const { rerender } = render(<FaqAccordion items={items} defaultOpen={1} />)
    expect(trigger('Where are my invoices?')).toHaveAttribute('aria-expanded', 'true')
    expect(trigger('How do I reset my password?')).toHaveAttribute('aria-expanded', 'false')
    rerender(<FaqAccordion key="n" items={items} defaultOpen={null} />)
    for (const button of screen.getAllByRole('button')) {
      expect(button).toHaveAttribute('aria-expanded', 'false')
    }
    rerender(<FaqAccordion key="p" items={items} defaultOpen={9} />)
    for (const button of screen.getAllByRole('button')) {
      expect(button).toHaveAttribute('aria-expanded', 'false')
    }
    rerender(<FaqAccordion key="m" items={items} defaultOpen={-1} />)
    for (const button of screen.getAllByRole('button')) {
      expect(button).toHaveAttribute('aria-expanded', 'false')
    }
  })

  it('controls its answer region from each question', () => {
    render(<FaqAccordion items={items} />)
    const button = trigger('How do I reset my password?')
    const region = document.getElementById(button.getAttribute('aria-controls')!)
    expect(region).toHaveTextContent('Use the reset link.')
  })

  it('opening the second question closes the first', async () => {
    const user = userEvent.setup()
    render(<FaqAccordion items={items} />)
    await user.click(trigger('Where are my invoices?'))
    await waitFor(() =>
      expect(trigger('Where are my invoices?')).toHaveAttribute('aria-expanded', 'true'),
    )
    expect(trigger('How do I reset my password?')).toHaveAttribute('aria-expanded', 'false')
  })

  it('pressing the open question closes it', async () => {
    const user = userEvent.setup()
    render(<FaqAccordion items={items} />)
    await user.click(trigger('How do I reset my password?'))
    await waitFor(() =>
      expect(trigger('How do I reset my password?')).toHaveAttribute('aria-expanded', 'false'),
    )
  })

  it('renders a node answer, such as a link', () => {
    render(<FaqAccordion items={items} defaultOpen={2} />)
    expect(screen.getByRole('link', { name: 'invite them' })).toHaveAttribute('href', '/team')
  })

  it('draws the questions at medium weight under a rule above the first, as the playback does', () => {
    const { container } = render(<FaqAccordion items={items} />)
    for (const button of screen.getAllByRole('button')) expect(button).toHaveClass('fw_medium')
    expect(container.firstElementChild).toHaveClass('bd-t-w_1px')
  })

  it('renders nothing for an empty list', () => {
    const { container } = render(<FaqAccordion items={[]} />)
    expect(container).toBeEmptyDOMElement()
  })

  it('keeps duplicate questions apart', async () => {
    const user = userEvent.setup()
    render(
      <FaqAccordion
        items={[
          { question: 'Same?', answer: 'One.' },
          { question: 'Same?', answer: 'Two.' },
        ]}
      />,
    )
    const [first, second] = screen.getAllByRole('button', { name: 'Same?' })
    expect(first).toHaveAttribute('aria-expanded', 'true')
    expect(second).toHaveAttribute('aria-expanded', 'false')
    await user.click(second!)
    await waitFor(() => expect(second).toHaveAttribute('aria-expanded', 'true'))
    expect(first).toHaveAttribute('aria-expanded', 'false')
  })
})
