import { defineConfig } from '@pandacss/dev'

export default defineConfig({
  // Tokens, recipes, conditions, globalCss and presets arrive with the design system's lib preset.
  designSystem: '@kemo/ui',
  preflight: true,
  include: ['./src/**/*.{ts,tsx}'],
  outdir: 'styled-system',
  jsxFramework: 'react',
  // The preview renders every recipe variant, and the reference pages and the Settings demo pass a
  // colour palette chosen at runtime, so every palette's class is generated up front. The library
  // itself never sets staticCss.
  staticCss: {
    recipes: '*',
    css: [{ properties: { colorPalette: ['gray', 'red', 'green', 'blue', 'orange', 'amber'] } }],
  },
})
