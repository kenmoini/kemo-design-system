import { defineConfig } from '@pandacss/dev'

export default defineConfig({
  designSystem: '@kenmoini/ui',
  include: ['./src/**/*.{ts,tsx}'],
  outdir: 'styled-system',
  jsxFramework: 'react',
})
