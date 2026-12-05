import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { Image } from './image'

describe('Image', () => {
  it('renders an img with its alt, covering by default', () => {
    render(<Image src="/a.png" alt="Avatar" />)
    const img = screen.getByRole('img', { name: 'Avatar' })
    expect(img.style.objectFit).toBe('cover')
  })
  it('maps fit and align to inline style and keeps the caller style', () => {
    render(
      <Image src="/a.png" alt="Photo" fit="contain" align="top left" style={{ opacity: 0.5 }} />,
    )
    const img = screen.getByRole('img', { name: 'Photo' })
    expect(img.style.objectFit).toBe('contain')
    expect(img.style.objectPosition).toBe('left top')
    expect(img.style.opacity).toBe('0.5')
  })
})
