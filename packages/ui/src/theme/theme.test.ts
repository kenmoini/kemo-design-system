import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { token } from '../../styled-system/tokens'
import { neutral } from './colors/neutral'
import { red } from './colors/red'
import { radii } from './radii'
import { button } from './recipes/button'
import { colors as baseColors } from './tokens/colors'

type Theme = '_light' | '_dark'
type SemanticColor = { value: Record<Theme, string> }

// The project's own semantic colours (`panda.config.ts`) reach a host through the built preset.
const PRESET = join(import.meta.dirname, '../../dist/panda/preset.mjs')

async function semanticColors(): Promise<Record<string, SemanticColor>> {
  if (!existsSync(PRESET)) {
    throw new Error(`${PRESET} is missing: run \`pnpm --filter @kenmoini/ui lib\` first.`)
  }
  const preset = (await import(/* @vite-ignore */ PRESET)) as {
    default: { theme: { extend: { semanticTokens: { colors: Record<string, SemanticColor> } } } }
  }
  return preset.default.theme.extend.semanticTokens.colors
}

const palettes: Record<string, unknown> = { red, gray: neutral, white: baseColors.white }

/** A colour reference such as `{colors.red.11}` or `{colors.gray.surface.bg}` as `#rrggbb`, in one theme. */
function resolve(ref: string, theme: Theme): string {
  const path = /^\{colors\.(.+)\}$/.exec(ref)?.[1]
  if (!path) return ref
  let node = palettes as Record<string, unknown> | undefined
  for (const key of path.split('.')) node = node?.[key] as Record<string, unknown> | undefined
  if (node && 'DEFAULT' in node) node = node.DEFAULT as Record<string, unknown>
  const value = node?.value as string | Record<Theme, string> | undefined
  if (value === undefined) throw new Error(`${ref} is not a colour this test can resolve`)
  return resolve(typeof value === 'string' ? value : value[theme], theme)
}

/** The WCAG 2 contrast ratio of two `#rrggbb` colours. */
function contrast(a: string, b: string): number {
  const luminance = (hex: string) => {
    const [r, g, b] = [1, 3, 5].map((i) => {
      const c = parseInt(hex.slice(i, i + 2), 16) / 255
      return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
    })
    return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!
  }
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (light! + 0.05) / (dark! + 0.05)
}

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
  // The field and fieldset recipes draw error text at `sm` in `error`, so it is small text and
  // must reach 4.5:1 where forms sit: on the canvas and on a card (`gray.surface.bg`).
  it('error text reads at 4.5:1 or more on the canvas and on a card, in both themes', async () => {
    const colors = await semanticColors()
    for (const theme of ['_light', '_dark'] as const) {
      const error = resolve(colors.error!.value[theme], theme)
      for (const surface of [colors.canvas!.value[theme], '{colors.gray.surface.bg}']) {
        const ratio = contrast(error, resolve(surface, theme))
        expect(ratio, `${error} on ${surface} (${theme})`).toBeGreaterThanOrEqual(4.5)
      }
    }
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
