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
 * How far, in px, the items of the top bar's row (the `banner`'s, or its inner row when the bar is
 * `contained`) reach past the row's padding on either side, once the fonts have loaded; 0 when every
 * shown item is inside it. A row that only fits because its padding absorbs the overhang still keeps
 * `scrollWidth` at the viewport's width, until a platform with wider glyphs (Linux Chromium rounds
 * each advance to a whole pixel) pushes the last item past the edge; this catches it on any platform.
 */
export const barOverhang = async (page: Page): Promise<number> => {
  await page.evaluate(() => document.fonts.ready)
  return page.getByRole('banner').evaluate((header) => {
    const row = getComputedStyle(header).display === 'flex' ? header : header.firstElementChild!
    const style = getComputedStyle(row)
    const box = row.getBoundingClientRect()
    const start = box.left + parseFloat(style.borderLeftWidth) + parseFloat(style.paddingLeft)
    const end = box.right - parseFloat(style.borderRightWidth) - parseFloat(style.paddingRight)
    let overhang = 0
    for (const item of row.children) {
      const { display, position } = getComputedStyle(item)
      // The skip link is absolutely positioned: not one of the row's items.
      if (display === 'none' || position === 'absolute' || position === 'fixed') continue
      const rect = item.getBoundingClientRect()
      overhang = Math.max(overhang, rect.right - end, start - rect.left)
    }
    return Math.round(overhang * 100) / 100
  })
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
