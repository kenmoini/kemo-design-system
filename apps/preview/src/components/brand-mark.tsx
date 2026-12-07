import { useId } from 'react'
import { css } from '../../styled-system/css'

export interface BrandMarkProps {
  letter?: string
  /**
   * `gray` (default) is a neutral square with a white letter. `current` fills the square with the
   * current text colour and cuts the letter out of it, so the letter is whatever is behind the mark:
   * it reads on any background the text colour reads on (a clear bar over a gradient, a solid bar in
   * either theme, a dark footer).
   */
  tone?: 'gray' | 'current'
}

/** The preview's stand-in logo: a 24px square with a letter ("A" by default). */
export function BrandMark({ letter = 'A', tone = 'gray' }: Readonly<BrandMarkProps>) {
  if (tone === 'current') return <CutOutMark letter={letter} />
  return (
    <svg
      width="24"
      height="24"
      viewBox="0 0 24 24"
      aria-hidden
      className={css({ color: 'gray.9', flexShrink: 0 })}
    >
      <rect width="24" height="24" rx="2" fill="currentColor" />
      <text
        x="12"
        y="16.5"
        textAnchor="middle"
        fontSize="13"
        fontWeight="700"
        className={css({ fill: 'white' })}
      >
        {letter}
      </text>
    </svg>
  )
}

/** The `current` tone: a square in the text colour with the letter masked out of it. */
function CutOutMark({ letter }: Readonly<{ letter: string }>) {
  const maskId = useId()
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden className={css({ flexShrink: 0 })}>
      <mask id={maskId}>
        {/* White keeps the square, black cuts it away. */}
        <rect width="24" height="24" rx="2" fill="white" />
        <text x="12" y="16.5" textAnchor="middle" fontSize="13" fontWeight="700" fill="black">
          {letter}
        </text>
      </mask>
      <rect width="24" height="24" rx="2" fill="currentColor" mask={`url(#${maskId})`} />
    </svg>
  )
}
