import { expect, type Locator, type Page, type test } from '@playwright/test'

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

/**
 * The element's computed border colour once its transitions have run: a colour still changing
 * reads as its starting value at first.
 */
export const settledBorderColor = async (target: Locator): Promise<string> => {
  await expect.poll(() => target.evaluate((el) => el.getAnimations().length)).toBe(0)
  return target.evaluate((el) => getComputedStyle(el).borderColor)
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

/**
 * Fails every test of the calling `describe` that logs a console error or throws an uncaught page
 * error, unless each error contains a substring the test declared with `expect(text)` (matched
 * against `message [source url]`). Call once at the top of the block; for new specs.
 */
export const guardErrors = (t: typeof test): { expect(text: string): void } => {
  let errors: string[] = []
  let expected: string[] = []
  t.beforeEach(({ page }) => {
    errors = []
    expected = []
    page.on('console', (message) => {
      if (message.type() === 'error') errors.push(`${message.text()} [${message.location().url}]`)
    })
    page.on('pageerror', (error) => errors.push(`pageerror: ${error.message}`))
  })
  t.afterEach(() => {
    expect(errors.filter((error) => !expected.some((text) => error.includes(text)))).toEqual([])
  })
  return {
    expect(text: string) {
      expected.push(text)
    },
  }
}
