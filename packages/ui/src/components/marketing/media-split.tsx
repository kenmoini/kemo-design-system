import type { ReactNode } from 'react'
import { styled } from '../../../styled-system/jsx'
import { Eyebrow } from './eyebrow'
import { MarketingSection } from './marketing-section'
import { SectionTitle } from './section-title'

export interface MediaSplitProps {
  /** Goes on the section; a hash link to it moves focus there. */
  id?: string
  eyebrow?: ReactNode
  title: ReactNode
  /** The text column's body (the page passes paragraphs). */
  children: ReactNode
  /** Any node: a cover with a caption, an image. */
  media: ReactNode
  /** From `md`, the media comes first. Below `md` the text is always first. */
  reverse?: boolean
}

/** A text column beside a media column from `md`; stacked below, text first. */
export function MediaSplit({
  id,
  eyebrow,
  title,
  children,
  media,
  reverse = false,
}: MediaSplitProps) {
  return (
    <MarketingSection id={id} tabIndex={-1} outline="none">
      <styled.div
        display="grid"
        gridTemplateColumns={{ base: '1fr', md: 'repeat(2, 1fr)' }}
        columnGap="8"
        rowGap="4"
        alignItems="center"
      >
        <styled.div minW="0" order={reverse ? { base: 0, md: 2 } : 0}>
          {eyebrow ? <Eyebrow>{eyebrow}</Eyebrow> : null}
          <SectionTitle mt={eyebrow ? '1' : '0'} mb="3">
            {title}
          </SectionTitle>
          <styled.div
            display="flex"
            flexDirection="column"
            gap="2"
            textStyle="md"
            color="fg.default"
          >
            {children}
          </styled.div>
        </styled.div>
        <styled.div minW="0" order={reverse ? { base: 0, md: 1 } : 0}>
          {media}
        </styled.div>
      </styled.div>
    </MarketingSection>
  )
}
