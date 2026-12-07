import { useId } from 'react'
import { styled } from '../../../styled-system/jsx'
import { MarketingSection } from './marketing-section'

export interface StatsBandItem {
  value: string
  label: string
}

export interface StatsBandProps {
  /** The band's accessible name; not shown. */
  label: string
  items: StatsBandItem[]
  /** Pulls the band up over the section above (the hero). */
  overlap?: boolean
}

/** Key numbers as cards: four across from `md`, two below. A `dl`, each card value first. */
export function StatsBand({ label, items, overlap = false }: StatsBandProps) {
  const labelId = useId()
  if (items.length === 0) return null
  return (
    <MarketingSection position="relative" {...(overlap ? { mt: { base: '-12', md: '-16' } } : {})}>
      <styled.span id={labelId} srOnly>
        {label}
      </styled.span>
      <styled.dl
        aria-labelledby={labelId}
        display="grid"
        gridTemplateColumns={{ base: 'repeat(2, 1fr)', md: 'repeat(4, 1fr)' }}
        gap={{ base: '3', md: '4' }}
        m="0"
      >
        {items.map((item, index) => (
          <styled.div
            key={`${index}-${item.label}`}
            display="flex"
            flexDirection="column-reverse"
            justifyContent="flex-end"
            bg="gray.surface.bg"
            borderWidth="1px"
            borderColor="border"
            borderRadius="l3"
            boxShadow="lg"
            p={{ base: '4', md: '5' }}
          >
            <styled.dt textStyle="sm" color="fg.muted">
              {item.label}
            </styled.dt>
            <styled.dd
              m="0"
              textStyle={{ base: '3xl', md: '4xl' }}
              fontWeight="semibold"
              letterSpacing="tight"
              fontVariantNumeric="tabular-nums"
            >
              {item.value}
            </styled.dd>
          </styled.div>
        ))}
      </styled.dl>
    </MarketingSection>
  )
}
