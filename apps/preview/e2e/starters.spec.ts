import { expect, test } from '@playwright/test'
import { guardErrors, open } from './helpers'

const ROUTES = ['/blank/fill', '/blank/site', '/blank/site-fill']
const FILL = ['/blank/fill', '/blank/site-fill']
const SIZES = [
  { width: 1440, height: 900 },
  { width: 375, height: 812 },
]

test.describe('starter routes', () => {
  // Every console error and uncaught error fails these tests.
  guardErrors(test)

  for (const route of ROUTES) {
    test(`${route} renders one h1 without console errors`, async ({ page }) => {
      const response = await page.goto(route)

      expect(response?.status()).toBe(200)
      await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1)
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
    })

    test(`${route} has no horizontal scroll at 375px`, async ({ page }) => {
      await page.setViewportSize({ width: 375, height: 812 })
      await open(page, route)

      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(375)
    })
  }

  for (const route of FILL) {
    for (const size of SIZES) {
      test(`${route} does not scroll the document at ${size.width}x${size.height}`, async ({
        page,
      }) => {
        await page.setViewportSize(size)
        await open(page, route)

        const heights = await page.evaluate(() => ({
          scroll: document.documentElement.scrollHeight,
          client: document.documentElement.clientHeight,
        }))
        expect(heights.scroll).toBe(heights.client)
      })
    }
  }

  test('/blank/site: the skip link is first in tab order and moves focus to main', async ({
    page,
  }) => {
    await open(page, '/blank/site')
    await page.keyboard.press('Tab')
    const skip = page.getByRole('link', { name: 'Skip to content' })
    await expect(skip).toBeFocused()

    await page.keyboard.press('Enter')
    await expect(page.locator('#main')).toBeFocused()
  })

  for (const [route, current] of [
    ['/blank/site', 'Starter'],
    ['/blank/site-fill', 'Full height'],
  ] as const) {
    test(`${route}: the site nav has distinct links and marks ${current} current`, async ({
      page,
    }) => {
      await open(page, route)
      const links = page.getByRole('navigation', { name: 'Site', exact: true }).getByRole('link')

      await expect(links).toHaveCount(3)
      const hrefs = await links.evaluateAll((els) => els.map((el) => el.getAttribute('href')))
      expect(new Set(hrefs).size).toBe(3)
      await expect(links.filter({ hasText: current })).toHaveAttribute('aria-current', 'page')
      await expect(page.locator('nav[aria-label="Site"] [aria-current="page"]')).toHaveCount(1)
    })
  }

  test('the preview panel lists the three starter routes under Pages', async ({ page }) => {
    await open(page, '/blank')
    await page.getByTestId('preview-panel-trigger').click()
    const dialog = page.getByRole('dialog', { name: 'Preview', exact: true })
    const pages = dialog
      .locator('section')
      .filter({ has: page.getByRole('heading', { name: 'Pages', exact: true }) })

    const links = [
      ['Blank page: full height', '/blank/fill'],
      ['Standalone blank page', '/blank/site'],
      ['Standalone blank page: full height', '/blank/site-fill'],
    ] as const
    for (const [name, href] of links) {
      await expect(pages.getByRole('link', { name, exact: true })).toHaveAttribute('href', href)
    }
  })

  test('/blank/site opens its links in a menu at 375px and Escape returns focus', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 375, height: 800 })
    await open(page, '/blank/site')

    const menu = page.getByRole('button', { name: 'Open menu' })
    await menu.click()
    const dialog = page.getByRole('dialog', { name: 'Menu' })
    await expect(dialog).toBeVisible()
    // Every link of the starter's nav, in order.
    const links = dialog.getByRole('navigation', { name: 'Site', exact: true }).getByRole('link')
    await expect(links).toHaveText(['Starter', 'Full height', 'Home'])
    for (const link of await links.all()) await expect(link).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(dialog).toBeHidden()
    await expect(menu).toBeFocused()
  })
})
