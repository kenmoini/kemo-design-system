import { forwardRef, type CSSProperties } from 'react'
import { styled } from '../../../styled-system/jsx'
import type { HTMLStyledProps } from '../../../styled-system/types'

interface ImageOptions {
  /**
   * How the image to fit within its bounds.
   * It maps to css `object-fit` property.
   * @type CSSProperties["objectFit"]
   */
  fit?: CSSProperties['objectFit'] | undefined
  /**
   * How to align the image within its bounds.
   * It maps to css `object-position` property.
   * @type CSSProperties["objectPosition"]
   */
  align?: CSSProperties['objectPosition'] | undefined
}

export interface ImageProps extends HTMLStyledProps<'img'>, ImageOptions {}

const StyledImage = styled('img')

export const Image = forwardRef<HTMLImageElement, ImageProps>(function Image(props, ref) {
  const { align, fit = 'cover', style, ...rest } = props
  return (
    <StyledImage ref={ref} {...rest} style={{ objectFit: fit, objectPosition: align, ...style }} />
  )
})
