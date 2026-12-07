import type { ReactNode } from 'react'
import { styled } from '../../../styled-system/jsx'
import { Heading, Text } from '../ui'
import { Eyebrow } from './eyebrow'

export interface SectionHeadingProps {
  eyebrow?: ReactNode
  title: ReactNode
  description?: ReactNode
  /** Nodes at the end of the row (centred below the text when `align` is `center`). */
  actions?: ReactNode
  align?: 'start' | 'center'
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
      flexWrap="wrap"
      gap="4"
      mb="5"
    >
      <styled.div minW="0" maxW="44rem">
        {eyebrow ? <Eyebrow>{eyebrow}</Eyebrow> : null}
        <Heading
          as="h2"
          id={id}
          textStyle={{ base: '2xl', md: '3xl' }}
          fontWeight="semibold"
          letterSpacing="tight"
          mt={eyebrow ? '1' : '0'}
        >
          {title}
        </Heading>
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
