import { css, cx } from '../../styled-system/css'

// The night surface: a block on the Nightfall gradient (the night `Hero`, the night `CtaBand`) or
// over it (`SiteLayout`'s clear overlay bar). Written once here; internal, in no barrel.

/** The class that forces Park's dark mode on a night surface. */
export const NIGHT_MODE = 'dark'

/** A night surface's own text colour: text its content does not colour follows the forced mode. */
export const nightText = { color: 'fg.default' } as const

/**
 * Outline buttons on a night surface take a translucent white border: the dark theme's grey one
 * is darker than the gradient and all but disappears. Tripwire: theme.test.ts, "outline buttons
 * read the palette variable the night surfaces override"; if it fails, fix this.
 */
export const nightOutline = {
  '--colors-color-palette-outline-border': '{colors.white.a6}',
} as const

/** A whole night block: forced dark, the Nightfall gradient, its text colour and outline border. */
export const nightBlock = cx(NIGHT_MODE, css({ bgGradient: 'auth', ...nightText, ...nightOutline }))
