import type { ReactNode } from 'react'
import { styled } from '../../../styled-system/jsx'
import { Text } from '../ui'
import { Eyebrow } from './eyebrow'
import { SectionTitle } from './section-title'

export interface SectionHeadingProps {
  eyebrow?: ReactNode
  title: ReactNode
  description?: ReactNode
  /** Nodes at the end of the row (centred below the text when `align` is `center`). */
  actions?: ReactNode
  align?: 'start' | 'center'
  /**
   * `false` keeps `actions` on the title's row at every width: the text narrows instead of the
   * row wrapping. Default `true`.
   */
  wrap?: boolean
  /** Goes on the `h2`, so a section can name itself with `aria-labelledby`. */
  id?: string
}

/** A section's eyebrow, `h2`, optional line and actions. */
export function SectionHeading({
  eyebrow,
  title,
  description,
  actions,
  align = 'start',
  wrap = true,
  id,
}: SectionHeadingProps) {
  const centered = align === 'center'
  return (
    <styled.div
      display="flex"
      flexDirection={centered ? 'column' : 'row'}
      alignItems={centered ? 'center' : 'flex-end'}
      justifyContent={centered ? 'center' : 'space-between'}
      textAlign={centered ? 'center' : 'start'}
      flexWrap={wrap ? 'wrap' : 'nowrap'}
      gap="4"
      mb="5"
    >
      <styled.div minW="0" maxW="44rem">
        {eyebrow ? <Eyebrow>{eyebrow}</Eyebrow> : null}
        <SectionTitle id={id} mt={eyebrow ? '1' : '0'}>
          {title}
        </SectionTitle>
        {description ? (
          <Text color="fg.muted" mt="1">
            {description}
          </Text>
        ) : null}
      </styled.div>
      {actions ? (
        <styled.div display="flex" flexWrap="wrap" gap="3">
          {actions}
        </styled.div>
      ) : null}
    </styled.div>
  )
}
