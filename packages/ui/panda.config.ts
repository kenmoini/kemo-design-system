import { defineConfig, definePlugin } from '@pandacss/dev'
import { animationStyles } from '~/theme/animation-styles'
import { colors as palettes } from '~/theme/colors'
import { conditions } from '~/theme/conditions'
import { globalCss } from '~/theme/global-css'
import { keyframes } from '~/theme/keyframes'
import { layerStyles } from '~/theme/layer-styles'
import { radii } from '~/theme/radii'
import { recipes, slotRecipes } from '~/theme/recipes'
import { textStyles } from '~/theme/text-styles'
import { chart } from '~/theme/tokens/chart'
import { colors } from '~/theme/tokens/colors'
import { durations } from '~/theme/tokens/durations'
import { easings } from '~/theme/tokens/easings'
import { fonts } from '~/theme/tokens/fonts'
import { gradients } from '~/theme/tokens/gradients'
import { shadows } from '~/theme/tokens/shadows'
import { zIndex } from '~/theme/tokens/z-index'

// Panda tracks a recipe's `jsx` names: a recipe with a synced list keeps it, one without keeps its
// default (the capitalised recipe key), and a wrapper that forwards variants to it is added to the
// list. `LinkButton` and `ActionButton` forward to the button recipe, `EntityDialog` to the dialog
// recipe, `TextField` and `PasswordField` (which wraps `PasswordInput`) to the input recipe, and
// `TextareaField` to the textarea recipe. `theme.extend` concatenates arrays only across config
// layers, and these recipes are declared in this config, so their lists are extended here (the
// synced recipe files stay as Park ships them). `track` takes the key and derives the default name
// from it, so the name cannot be mistyped.
function track<K extends string, T extends Record<K, { jsx?: (string | RegExp)[] }>>(
  set: T,
  key: K,
  ...names: string[]
): T[K] {
  const recipe = set[key]
  const defaultName = key.charAt(0).toUpperCase() + key.slice(1)
  return { ...recipe, jsx: [...(recipe.jsx ?? [defaultName]), ...names] }
}

const trackedRecipes = {
  ...recipes,
  button: track(recipes, 'button', 'LinkButton', 'ActionButton'),
  input: track(recipes, 'input', 'TextField', 'PasswordField'),
  textarea: track(recipes, 'textarea', 'TextareaField'),
}
const trackedSlotRecipes = {
  ...slotRecipes,
  dialog: track(slotRecipes, 'dialog', 'EntityDialog'),
}

// Park UI uses Radix 12-step palettes; drop Panda's 50–950 color scale (documented by Park UI).
const removePandaPresetColors = definePlugin({
  name: 'Remove Panda Preset Colors',
  hooks: {
    'preset:resolved': ({ utils, preset, name }) =>
      name === '@pandacss/preset-panda'
        ? utils.omit(preset, ['theme.tokens.colors', 'theme.semanticTokens.colors'])
        : preset,
  },
})

export default defineConfig({
  // Panda v2 never adds preset-base implicitly.
  presets: ['@pandacss/preset-base', '@pandacss/preset-panda'],
  plugins: [removePandaPresetColors],
  preflight: true,
  include: ['./src/**/*.{ts,tsx}'],
  // Keep tests, their set-up and their fixtures (`test-content.tsx`, `test-posts.tsx`, `test-data.ts`,
  // `test-fixtures.ts`) out of the shipped manifest (buildinfo.json) so consumers get no test-only
  // styles. The package's `files` leaves the same files out of the tarball.
  exclude: ['./src/**/*.test.{ts,tsx}', './src/test/**', './src/**/test-*.{ts,tsx}'],
  outdir: 'styled-system',
  jsxFramework: 'react',
  // Recharts props such as stroke, fill, width and cursor share CSS property names but are SVG/Recharts
  // props, not style props: extracting them ships dead utilities and nested-property warnings.
  jsxMatchTag: [{ from: 'recharts', ignore: true }],
  // No staticCss: `panda lib` bakes this config into the preset every consumer loads; the preview app sets it.
  // The consumer check relies on this (STYLESHEET_RULES in scripts/release/consumer-check.mjs): a
  // staticCss here would make its `.button--size_2xl` assertion pass without the app's own code.
  // No prefix (pre-publish decision).
  conditions,
  globalCss: {
    extend: {
      ...globalCss.extend,
      html: {
        // Keeps Park's colorPalette: 'gray'; gray aliases neutral below, so the accent is neutral.
        ...globalCss.extend.html,
        '--global-font-body': 'fonts.body',
        '--global-font-mono': 'fonts.mono',
      },
      // `html { colorPalette }` resolves the palette variables in the page's color mode, and
      // descendants inherit the resolved values. Re-declare them on every subtree that forces a
      // mode (the auth drawer's `.dark`, say) so buttons and focus rings follow that mode.
      '.dark, .light': { colorPalette: 'gray' },
      // `SiteLayout`'s pinned bar (`sticky`, or `overlay`) covers the top of the viewport: hash
      // targets, scripted `scrollIntoView` and focus scrolling stop below it. `static` bars and
      // the console shell are not matched.
      'html:has([data-header="sticky"], [data-header="overlay"])': {
        scrollPaddingTop: '{sizes.14}',
      },
      // The bar's own content is already clear of it, but Chrome scrolls a sticky element's content
      // as if it could leave the padding: focus moving into a pinned bar mid-page would scroll the
      // page by half a viewport. Its snap area moves down by the padding, so it counts as in view.
      '[data-header="sticky"] *, [data-header="overlay"] *': {
        scrollMarginTop: 'calc(-1 * {sizes.14})',
        scrollMarginBottom: '{sizes.14}',
      },
    },
  },
  theme: {
    extend: {
      animationStyles,
      recipes: trackedRecipes,
      slotRecipes: trackedSlotRecipes,
      keyframes,
      layerStyles,
      textStyles,
      tokens: { colors, durations, easings, gradients, zIndex, fonts },
      semanticTokens: {
        colors: {
          ...palettes,
          gray: palettes.neutral,
          chart,
          fg: {
            default: { value: { _light: '{colors.gray.12}', _dark: '{colors.gray.12}' } },
            muted: { value: { _light: '{colors.gray.11}', _dark: '{colors.gray.11}' } },
            subtle: { value: { _light: '{colors.gray.10}', _dark: '{colors.gray.10}' } },
          },
          // Not in Park's __init; its global-css body background uses it.
          canvas: { value: { _light: '{colors.gray.1}', _dark: '{colors.gray.1}' } },
          nightfall: { value: { _light: '#130c1f', _dark: '#130c1f' } },
          border: { value: { _light: '{colors.gray.4}', _dark: '{colors.gray.4}' } },
          // Error text is `sm`, so it needs 4.5:1 on the canvas and on a card: light red.9 gives
          // 3.8, red.11 5.1; dark red.9 gives 4.8 on both, so dark keeps it.
          error: { value: { _light: '{colors.red.11}', _dark: '{colors.red.9}' } },
        },
        shadows,
        radii,
      },
    },
  },
})
