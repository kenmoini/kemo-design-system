import { describe, expect, it } from 'vitest'
import { token } from '../../styled-system/tokens'
import { radii } from './radii'
import { button } from './recipes/button'

describe('theme tokens', () => {
  it('fonts point at the DM Sans variable with DM Sans and sans-serif fallbacks', () => {
    expect(token('fonts.body')).toBe(
      "var(--font-dm-sans, 'DM Sans'), ui-sans-serif, system-ui, sans-serif",
    )
    expect(token('fonts.heading')).toBe(token('fonts.body'))
  })
  it("defines the 'code' font Park's Code recipe uses, matching mono", () => {
    expect(token('fonts.code')).toBe(token('fonts.mono'))
    expect(token('fonts.code')).toContain('monospace')
  })
  it('defines the emphasized drawer easings', () => {
    expect(token('easings.emphasized-in')).toBeDefined()
    expect(token('easings.emphasized-out')).toBeDefined()
  })
  it('defines the XS radius scale as semantic tokens', () => {
    expect(radii.l1.value).toBe('0.0625rem')
    expect(radii.l2.value).toBe('{radii.xs}')
    expect(radii.l3.value).toBe('{radii.sm}')
  })
  it('generates the radius tokens', () => {
    expect(token.var('radii.l1')).toBe('var(--radii-l1)')
    expect(token.var('radii.l2')).toBe('var(--radii-l2)')
    expect(token.var('radii.l3')).toBe('var(--radii-l3)')
  })
  it('aliases gray to the neutral palette as a CSS variable reference', () => {
    const gray9 = token('colors.gray.9')
    expect(typeof gray9).toBe('string')
    expect(gray9).not.toBe('')
    expect(gray9.startsWith('var(')).toBe(true)
  })
  it('defines the canvas semantic color', () => {
    expect(token('colors.canvas')).toBeDefined()
  })
  it('defines the nightfall semantic color', () => {
    expect(token('colors.nightfall')).toBeDefined()
  })
  it('includes the blue palette fetched at init', () => {
    expect(token('colors.blue.9')).toBeDefined()
  })
  it('defines the Nightfall auth gradient', () => {
    expect(token('gradients.auth')).toContain('linear-gradient(135deg, #4a0f26 0%')
    expect(token('gradients.status')).toContain('rgba(12, 8, 22, 0.58)')
    expect(token('gradients.cover4')).toContain('#c2542d')
  })
  it('defines the dataviz chart series tokens', () => {
    expect(token('colors.chart.1').startsWith('var(')).toBe(true)
    expect(token.var('colors.chart.5')).toBe('var(--colors-chart-5)')
  })
  it('includes the amber palette', () => {
    expect(token.var('colors.amber.9')).toBe('var(--colors-amber-9)')
  })
  // Tripwire. The night surface (`lib/night.ts`: `Hero` and `CtaBand` on night, and `SiteLayout`'s
  // clear overlay bar) gives outline buttons a light border by setting
  // `--colors-color-palette-outline-border` (`nightOutline`). That holds only while the synced button
  // recipe's outline variant reads `colorPalette.outline.border` and Panda names that token's
  // variable so; if either changes (a Park re-sync, a Panda upgrade), those buttons fall back to the
  // dark grey border, nearly invisible on the gradient. Fix `nightOutline` to match.
  it('outline buttons read the palette variable the night surfaces override', () => {
    expect(button.variants?.variant?.outline?.borderColor).toBe('colorPalette.outline.border')
    expect(token.var('colors.colorPalette.outline.border')).toBe(
      'var(--colors-color-palette-outline-border)',
    )
  })
})
