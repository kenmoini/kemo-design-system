import type { ReactNode } from 'react'
import { cva } from '../../../styled-system/css'
import { styled } from '../../../styled-system/jsx'

export interface FeatureGridItem {
  icon?: ReactNode
  title: string
  description: string
}

export interface FeatureGridProps {
  items: FeatureGridItem[]
  /** Columns from `lg`; two from `md`, one below. Default 4. */
  columns?: 2 | 3 | 4
}

// Literal entries so Panda extracts each column count.
const gridStyle = cva({
  base: {
    display: 'grid',
    listStyle: 'none',
    m: '0',
    p: '0',
    gap: { base: '2', md: '3' },
    gridTemplateColumns: { base: '1fr', md: 'repeat(2, 1fr)' },
  },
  variants: {
    columns: {
      2: {},
      3: { lg: { gridTemplateColumns: 'repeat(3, 1fr)' } },
      4: { lg: { gridTemplateColumns: 'repeat(4, 1fr)' } },
    },
  },
})

/** Cards with an icon tile, a title and a line: icon beside the text on phones, above it from `md`. */
export function FeatureGrid({ items, columns = 4 }: FeatureGridProps) {
  if (items.length === 0) return null
  return (
    <styled.ul role="list" className={gridStyle({ columns })}>
      {items.map((item, index) => (
        <styled.li
          key={`${index}-${item.title}`}
          display="grid"
          gridTemplateColumns={{ base: item.icon ? '2.25rem 1fr' : '1fr', md: '1fr' }}
          columnGap="3"
          alignContent="start"
          bg="gray.surface.bg"
          borderWidth="1px"
          borderColor="border"
          borderRadius="l3"
          p={{ base: '3', md: '5' }}
        >
          {item.icon ? (
            <styled.span
              aria-hidden="true"
              display="grid"
              placeItems="center"
              w="9"
              h="9"
              borderRadius="l1"
              bg="gray.subtle.bg"
              _icon={{ boxSize: '4.5' }}
              gridRow={{ base: 'span 2', md: 'auto' }}
              mb={{ base: '0', md: '3' }}
            >
              {item.icon}
            </styled.span>
          ) : null}
          <styled.b textStyle="md" fontWeight="semibold">
            {item.title}
          </styled.b>
          <styled.span textStyle="sm" color="fg.muted">
            {item.description}
          </styled.span>
        </styled.li>
      ))}
    </styled.ul>
  )
}
