import { defineConfig, devices } from '@playwright/test'

// Checks the static export (`make pages-build`) through a server that answers like GitHub Pages.
// It does not build: run it after the export, and keep :3100 for the main suite.
export default defineConfig({
  testDir: './e2e-pages',
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? 'github' : 'list',
  use: { baseURL: 'http://localhost:3101' },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    command: 'node ../../scripts/pages/serve.mjs out --base /kemo-design-system --port 3101',
    url: 'http://localhost:3101/kemo-design-system/',
    reuseExistingServer: false,
    timeout: 60_000,
  },
})
