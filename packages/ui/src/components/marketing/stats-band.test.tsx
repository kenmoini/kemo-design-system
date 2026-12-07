import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { StatsBand } from './stats-band'

const items = [
  { value: '2019', label: 'Founded' },
  { value: '38', label: 'People' },
]

describe('StatsBand', () => {
  it('is a dl named by its label with a dt and dd per item', () => {
    const { container } = render(<StatsBand label="Kemo in numbers" items={items} />)
    const dl = container.querySelector('dl')!
    const name = document.getElementById(dl.getAttribute('aria-labelledby')!)
    expect(name).toHaveTextContent('Kemo in numbers')
    expect(dl.querySelectorAll('dt')).toHaveLength(2)
    expect(dl.querySelectorAll('dd')).toHaveLength(2)
    expect(screen.getByText('Founded').tagName).toBe('DT')
    expect(screen.getByText('2019').tagName).toBe('DD')
  })

  it('renders nothing for an empty list', () => {
    const { container } = render(<StatsBand label="n" items={[]} overlap />)
    expect(container).toBeEmptyDOMElement()
  })
})
