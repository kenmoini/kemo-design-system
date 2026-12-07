import { useId } from 'react'
import { styled } from '../../../styled-system/jsx'
import { Eyebrow } from './eyebrow'
import { MarketingSection } from './marketing-section'

export interface LogoCloudItem {
  name: string
  /** An image URL; without it the name is shown as a muted wordmark. */
  src?: string
}

export interface LogoCloudProps {
  /** The visible, centred eyebrow; it names the list. */
  label: string
  logos: LogoCloudItem[]
}

/**
 * Customer logos under a centred eyebrow: spread across the row from `md` (wrapping to another
 * row when they do not fit), three across on phones.
 */
export function LogoCloud({ label, logos }: LogoCloudProps) {
  const labelId = useId()
  if (logos.length === 0) return null
  return (
    <MarketingSection>
      <Eyebrow id={labelId} textAlign="center">
        {label}
      </Eyebrow>
      {/* `role="list"`: Safari drops a list-style-none list's semantics without it. */}
      <styled.ul
        role="list"
        aria-labelledby={labelId}
        listStyle="none"
        m="0"
        p="0"
        mt="4"
        display={{ base: 'grid', md: 'flex' }}
        flexWrap={{ md: 'wrap' }}
        gridTemplateColumns="repeat(3, 1fr)"
        justifyContent="space-between"
        alignItems="center"
        rowGap="4"
        columnGap={{ base: '3', md: '4' }}
        textAlign="center"
      >
        {logos.map((logo, index) => (
          <styled.li
            key={`${index}-${logo.name}`}
            display="flex"
            justifyContent="center"
            alignItems="center"
          >
            {logo.src ? (
              <styled.img src={logo.src} alt={logo.name} h="6" w="auto" opacity="0.6" />
            ) : (
              <styled.span
                textStyle={{ base: 'md', md: 'lg' }}
                fontWeight="bold"
                letterSpacing="tight"
                color="fg.muted"
              >
                {logo.name}
              </styled.span>
            )}
          </styled.li>
        ))}
      </styled.ul>
    </MarketingSection>
  )
}
