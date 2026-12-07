import { css, cx } from '../../../styled-system/css'
import { styled } from '../../../styled-system/jsx'
import { hashPreset } from '../../lib/cover-preset'
import { BlogCover } from '../blog-cover/blog-cover'

export interface TeamPerson {
  name: string
  role: string
  location?: string
  /** Shown on the gradient tile; default the first letters of the first and last name. */
  initials?: string
  /** A gradient preset; default one picked stably from the name. */
  cover?: 1 | 2 | 3 | 4 | 5 | 6
  /** A photo that fills the tile in place of the gradient. */
  image?: { src: string; alt: string }
}

export interface TeamGridProps {
  people: TeamPerson[]
  /**
   * Shows the first six people below `lg` and the first four below `md` (everyone from `lg`).
   * Default `false`: everyone at every width.
   */
  trim?: boolean
}

/** A stable gradient preset (1 to 6) for a name: the same name always gets the same one. */
export function presetFor(name: string): 1 | 2 | 3 | 4 | 5 | 6 {
  return hashPreset(name)
}

/** The first letters of the first and last word of a name (one letter for a single word). */
export function initialsOf(name: string): string {
  const words = name.split(/\s+/).filter(Boolean)
  if (words.length === 0) return ''
  const first = [...words[0]!][0]!
  const last = words.length > 1 ? [...words[words.length - 1]!][0]! : ''
  return (first + last).toUpperCase()
}

const grid = css({
  display: 'grid',
  listStyle: 'none',
  m: '0',
  p: '0',
  gridTemplateColumns: { base: 'repeat(2, 1fr)', md: 'repeat(3, 1fr)', lg: 'repeat(4, 1fr)' },
  columnGap: { base: '3', md: '4' },
  rowGap: { base: '4', md: '6' },
})

// With `trim`: everyone from `lg`; the first six from `md` to `lg`; the first four on phones. Rules
// only hide (range conditions), never re-show, so none can undo another. The extra tiles are
// `display: none` (out of the accessibility tree), by position, so server and client markup match.
const trimmed = css({
  '& > li:nth-child(n + 5)': { display: { mdDown: 'none' } },
  '& > li:nth-child(n + 7)': { display: { lgDown: 'none' } },
})

/** Portrait tiles (gradient with initials, or a photo), then the name and "role · place". */
export function TeamGrid({ people, trim = false }: TeamGridProps) {
  if (people.length === 0) return null
  return (
    <ul role="list" className={cx(grid, trim && trimmed)}>
      {people.map((person, index) => (
        <styled.li key={`${index}-${person.name}`} minW="0">
          <styled.div position="relative" h={{ base: '28', md: '36' }}>
            <BlogCover
              cover={person.image ?? { preset: person.cover ?? presetFor(person.name) }}
              w="full"
              h="full"
            />
            {person.image ? null : (
              <styled.span
                aria-hidden="true"
                position="absolute"
                inset="0"
                display="grid"
                placeItems="center"
                color="white"
                textStyle={{ base: '2xl', md: '3xl' }}
                fontWeight="semibold"
              >
                {person.initials ?? initialsOf(person.name)}
              </styled.span>
            )}
          </styled.div>
          <styled.b display="block" textStyle="md" fontWeight="medium" mt="2">
            {person.name}
          </styled.b>
          <styled.span display="block" textStyle="sm" color="fg.muted">
            {person.location ? `${person.role} · ${person.location}` : person.role}
          </styled.span>
        </styled.li>
      ))}
    </ul>
  )
}
