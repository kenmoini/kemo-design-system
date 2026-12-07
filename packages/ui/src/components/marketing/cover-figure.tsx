import type { ComponentProps } from 'react'
import { styled } from '../../../styled-system/jsx'
import type { BlogCoverSpec } from '../../lib/blog-types'
import { BlogCover } from '../blog-cover/blog-cover'

export interface CoverFigureProps extends Omit<ComponentProps<typeof styled.figure>, 'children'> {
  cover: BlogCoverSpec
  /** Shown over the cover's lower edge. */
  caption?: string
}

/**
 * A cover (gradient preset or photo) with its caption over the lower edge; the caller sets the size.
 * The figure is named by its `figcaption`.
 */
export function CoverFigure({ cover, caption, ...rest }: CoverFigureProps) {
  return (
    <styled.figure position="relative" m="0" borderRadius="l2" overflow="hidden" {...rest}>
      <BlogCover cover={cover} w="full" h="full" />
      {'src' in cover && caption ? (
        // A photo can be light where the caption sits: a scrim keeps the white text legible.
        <styled.span
          aria-hidden="true"
          position="absolute"
          inset="0"
          bgGradient="to-t"
          gradientFrom="black.a8"
          gradientTo="transparent"
        />
      ) : null}
      {caption ? (
        <styled.figcaption position="absolute" insetX="4" bottom="3" color="white" textStyle="sm">
          {caption}
        </styled.figcaption>
      ) : null}
    </styled.figure>
  )
}
