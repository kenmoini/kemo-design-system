import type { Page } from '@playwright/test'

/**
 * Resolves once React has hydrated the page (the root layout sets `<html data-hydrated>`). A click or
 * keystroke in the few ms between `load` and hydration is lost, so tests wait for it.
 */
export const hydrated = (page: Page): Promise<void> =>
  page.locator('html[data-hydrated]').waitFor({ state: 'attached' })

/** Navigates to `path`, then waits for hydration. */
export const open = async (page: Page, path: string): Promise<void> => {
  await page.goto(path)
  await hydrated(page)
}

/** Collects the page's console errors and uncaught errors; read the returned array after acting. */
export const watchErrors = (page: Page): string[] => {
  const errors: string[] = []
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text())
  })
  page.on('pageerror', (error) => errors.push(`pageerror: ${error.message}`))
  return errors
}
