import { defineConfig, devices } from '@playwright/test'

// The base path the export was built with (the Makefile's `PAGES_BASE_PATH`).
const base = process.env.PAGES_BASE_PATH ?? '/kemo-design-system'

// Checks the static export (`make pages-build`) through a server that answers like GitHub Pages.
// It does not build: run it after the export, and keep :3100 for the main suite.
export default defineConfig({
  testDir: './e2e-pages',
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  // The html report is what the workflow uploads when the run fails.
  reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : 'list',
  use: { baseURL: 'http://localhost:3101', trace: 'on-first-retry' },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    command: `node ../../scripts/pages/serve.mjs out --base ${base} --port 3101`,
    url: `http://localhost:3101${base}/`,
    reuseExistingServer: false,
    timeout: 60_000,
  },
})
