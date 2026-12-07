import { expect, type Locator, type Page, test } from '@playwright/test'
import { guardErrors, hydrated, open } from './helpers'

guardErrors(test)

const STORY_TITLE = 'Built by people who carry the pager'
const VALUES_TITLE = 'What we hold to'

/** The top bar. */
const bar = (page: Page) => page.locator('header[data-header]')

/** The bar's computed background colour. */
const barBackground = (page: Page) =>
  bar(page).evaluate((el) => getComputedStyle(el).backgroundColor)

/** True when a colour is fully transparent. */
const isTransparent = (color: string) => color === 'transparent' || /,\s*0\)$/.test(color)

/** Waits for the bar's 200 ms colour transition to settle and returns its final background. */
async function settledBackground(page: Page): Promise<string> {
  let previous = ''
  await expect
    .poll(async () => {
      const current = await barBackground(page)
      const settled = current === previous
      previous = current
      return settled
    })
    .toBe(true)
  return previous
}

/** Scrolls the document by `y` from the top. */
const scrollTo = (page: Page, y: number) => page.evaluate((top) => window.scrollTo(0, top), y)

/** Scrolls until the element's top edge is `offset` px below the viewport's top. */
const scrollToTop = (page: Page, target: Locator, offset = 0) =>
  target.evaluate(
    (el, gap) => window.scrollTo(0, window.scrollY + el.getBoundingClientRect().top - gap),
    offset,
  )

/** Waits until the heading's top is at or below the bar's lower edge. */
const expectBelowBar = (page: Page, heading: Locator) =>
  expect
    .poll(async () => {
      const [barBottom, headingTop] = await Promise.all([
        bar(page).evaluate((el) => el.getBoundingClientRect().bottom),
        heading.evaluate((el) => el.getBoundingClientRect().top),
      ])
      return headingTop >= barBottom
    })
    .toBe(true)

/** The values card's own background (the list item that holds "Calm over clever"). */
const cardBackground = (page: Page) =>
  page
    .getByRole('listitem')
    .filter({ hasText: 'Calm over clever' })
    .evaluate((el) => getComputedStyle(el).backgroundColor)

/** The footer element's own background. */
const footerBackground = (page: Page) =>
  page.locator('footer').evaluate((el) => getComputedStyle(el).backgroundColor)

/** How many of the team list's tiles are shown. */
const visibleTeamTiles = (page: Page) =>
  page
    .getByRole('heading', { level: 2, name: '38 people in 11 countries' })
    .locator('xpath=ancestor::section[1]')
    .locator('ul > li')
    .evaluateAll((items) => items.filter((li) => getComputedStyle(li).display !== 'none').length)

test.describe('About page', () => {
  test('answers 200 with one h1 and no console error', async ({ page }) => {
    const response = await page.goto('/about')
    expect(response?.status()).toBe(200)
    await hydrated(page)
    await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1)
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(
      'We build the console we wanted to be on call with.',
    )
  })

  for (const width of [375, 768]) {
    test(`does not scroll sideways at ${width} px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 800 })
      await open(page, '/about')
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      )
      expect(overflow).toBeLessThanOrEqual(0)
    })
  }

  test('the bar is clear over the hero, solid after it and clear again at the top', async ({
    page,
  }) => {
    await open(page, '/about')
    await expect(bar(page)).toHaveAttribute('data-header', 'overlay')
    await expect(bar(page)).toHaveAttribute('data-clear', '')
    await expect.poll(() => barBackground(page).then(isTransparent)).toBe(true)

    await scrollToTop(page, page.getByRole('heading', { level: 2, name: VALUES_TITLE }))
    await expect(bar(page)).not.toHaveAttribute('data-clear')
    await expect(bar(page)).toHaveAttribute('data-scrolled', '')
    await expect.poll(() => barBackground(page).then(isTransparent)).toBe(false)

    await scrollTo(page, 0)
    await expect(bar(page)).toHaveAttribute('data-clear', '')
    await expect(bar(page)).not.toHaveAttribute('data-scrolled')
    await expect.poll(() => barBackground(page).then(isTransparent)).toBe(true)
  })

  test('the bar turns solid once the hero’s last button is above its lower edge', async ({
    page,
  }) => {
    await open(page, '/about')
    await expect(bar(page)).toHaveAttribute('data-clear', '')
    // How far to scroll so the hero's lower button's bottom is `gap` px above the bar's lower edge.
    const scrollFor = (gap: number) =>
      page.evaluate((offset) => {
        const header = document.querySelector('header[data-header]')!.getBoundingClientRect()
        // The hero's buttons are the ones above the hero's end marker (the closing band has its own).
        const end = document.querySelector('[data-site-hero-end]')!.getBoundingClientRect().top
        const buttons = [...document.querySelectorAll('main a')]
          .filter((a) => a.textContent === 'Read our story' || a.textContent === 'See open roles')
          .map((a) => a.getBoundingClientRect().bottom)
          .filter((bottom) => bottom <= end + 1)
        return window.scrollY + Math.max(...buttons) - header.bottom + offset
      }, gap)
    // 12 px below the bar's lower edge: still clear.
    await scrollTo(page, await scrollFor(-12))
    await expect(bar(page)).toHaveAttribute('data-clear', '')
    await expect.poll(() => barBackground(page).then(isTransparent)).toBe(true)
    // 4 px above it: solid.
    await scrollTo(page, await scrollFor(4))
    await expect(bar(page)).not.toHaveAttribute('data-clear')
    await expect.poll(() => barBackground(page).then(isTransparent)).toBe(false)
    await scrollTo(page, 0)
    await expect(bar(page)).toHaveAttribute('data-clear', '')
  })

  test('the solid bar differs between the light and the dark theme', async ({ page }) => {
    const solid: Record<string, string> = {}
    for (const scheme of ['light', 'dark'] as const) {
      await page.emulateMedia({ colorScheme: scheme })
      await open(page, '/about')
      await expect(bar(page)).toHaveAttribute('data-clear', '')
      await expect.poll(() => barBackground(page).then(isTransparent)).toBe(true)
      await scrollToTop(page, page.getByRole('heading', { level: 2, name: VALUES_TITLE }))
      await expect(bar(page)).not.toHaveAttribute('data-clear')
      solid[scheme] = await settledBackground(page)
      expect(isTransparent(solid[scheme]!)).toBe(false)
      await scrollTo(page, 0)
      await expect(bar(page)).toHaveAttribute('data-clear', '')
      await expect.poll(() => barBackground(page).then(isTransparent)).toBe(true)
    }
    expect(solid.dark).not.toBe(solid.light)
  })

  test('opening /about#story ends with a solid bar and the story heading below it', async ({
    page,
  }) => {
    await open(page, '/about#story')
    await expect(bar(page)).not.toHaveAttribute('data-clear')
    await expect.poll(() => barBackground(page).then(isTransparent)).toBe(false)
    const heading = page.getByRole('heading', { level: 2, name: STORY_TITLE })
    await expect(heading).toBeInViewport()
    await expectBelowBar(page, heading)
  })

  test('the footer is the same in both themes and a values card is not', async ({ page }) => {
    const footers: string[] = []
    const cards: string[] = []
    for (const scheme of ['light', 'dark'] as const) {
      await page.emulateMedia({ colorScheme: scheme })
      await open(page, '/about')
      footers.push(await footerBackground(page))
      cards.push(await cardBackground(page))
    }
    expect(isTransparent(footers[0]!)).toBe(false)
    expect(isTransparent(cards[0]!)).toBe(false)
    expect(isTransparent(cards[1]!)).toBe(false)
    expect(footers[1]).toBe(footers[0])
    expect(cards[1]).not.toBe(cards[0])
  })

  test('the footer holds its navigation and legal list', async ({ page }) => {
    await open(page, '/about')
    const footer = page.locator('footer')
    const nav = footer.getByRole('navigation', { name: 'Footer' })
    for (const group of ['Product', 'Company', 'Support']) {
      await expect(nav.getByText(group, { exact: true })).toBeVisible()
    }
    await expect(footer.getByRole('list', { name: 'Legal' })).toBeVisible()
  })

  test('the hero and the closing band link to /careers and /contact', async ({ page }) => {
    await open(page, '/about')
    const main = page.getByRole('main')
    await expect(main.getByRole('link', { name: 'See open roles' })).toHaveCount(2)
    for (const link of await main.getByRole('link', { name: 'See open roles' }).all()) {
      await expect(link).toHaveAttribute('href', '/careers')
    }
    await expect(main.getByRole('link', { name: 'Contact us' })).toHaveAttribute('href', '/contact')
  })

  test('"Read our story" brings the story heading into view below the bar', async ({ page }) => {
    // A short viewport, so the heading is surely below the fold before the click.
    await page.setViewportSize({ width: 1440, height: 700 })
    await open(page, '/about')
    const heading = page.getByRole('heading', { level: 2, name: STORY_TITLE })
    await expect(heading).not.toBeInViewport()
    const link = page.getByRole('link', { name: 'Read our story' })
    await expect(link).toHaveAttribute('href', '#story')
    await link.click()
    await expect(page).toHaveURL(/#story$/)
    await expect(heading).toBeInViewport()
    await expectBelowBar(page, heading)
  })

  test('the team shows 8 people at 1440, 6 at 800 and 4 at 375', async ({ page }) => {
    for (const [width, count] of [
      [1440, 8],
      [800, 6],
      [375, 4],
    ] as const) {
      await page.setViewportSize({ width, height: 900 })
      await open(page, '/about')
      expect(await visibleTeamTiles(page)).toBe(count)
    }
  })

  test.describe('phone menu', () => {
    test.use({ viewport: { width: 375, height: 800 } })

    const dialog = (page: Page) => page.getByRole('dialog', { name: 'Menu' })

    async function openMenu(page: Page) {
      await open(page, '/about')
      await expect(page.getByTestId('preview-panel-trigger')).toBeVisible()
      await page.getByRole('button', { name: 'Open menu' }).click()
      await expect(dialog(page)).toBeVisible()
    }

    test('opens with the site links and both buttons', async ({ page }) => {
      await openMenu(page)
      const menu = dialog(page)
      const nav = menu.getByRole('navigation', { name: 'Site' })
      await expect(nav.getByRole('link', { name: 'About' })).toHaveAttribute('aria-current', 'page')
      await expect(nav.getByRole('link', { name: 'Blog' })).toBeVisible()
      await expect(nav.getByRole('link', { name: 'Community' })).toBeVisible()
      await expect(menu.getByRole('link', { name: 'See open roles' })).toHaveAttribute(
        'href',
        '/careers',
      )
      const signIn = menu.getByRole('link', { name: 'Sign in' })
      await expect(signIn).toHaveAttribute('href', '/login')
      // Not covered by anything: the preview panel's trigger is hidden behind the open menu.
      await expect(page.getByTestId('preview-panel-trigger')).toBeHidden()
      await signIn.click({ trial: true })
    })

    test('Escape closes it, focus returns to the trigger and the page scrolls', async ({
      page,
    }) => {
      await openMenu(page)
      await page.keyboard.press('Escape')
      await expect(dialog(page)).toBeHidden()
      await expect(page.getByRole('button', { name: 'Open menu' })).toBeFocused()
      await page.mouse.wheel(0, 400)
      await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(0)
    })

    test('Blog navigates and no menu is open there', async ({ page }) => {
      await openMenu(page)
      await dialog(page)
        .getByRole('navigation', { name: 'Site' })
        .getByRole('link', { name: 'Blog' })
        .click()
      await expect(page).not.toHaveURL(/\/about/)
      await hydrated(page)
      await expect(page.getByRole('dialog', { name: 'Menu' })).toHaveCount(0)
    })

    test('growing the viewport to 1024 closes it', async ({ page }) => {
      await openMenu(page)
      await page.setViewportSize({ width: 1024, height: 800 })
      await expect(dialog(page)).toHaveCount(0)
      await expect(page.getByRole('button', { name: 'Open menu' })).toBeHidden()
      // The page is not left locked.
      await page.evaluate(() => window.scrollTo(0, 300))
      await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(0)
    })
  })

  test.describe('carousel at 1440', () => {
    test.use({ viewport: { width: 1440, height: 900 } })

    const group = (page: Page) => page.getByRole('region', { name: 'Life at Kemo' })
    const prev = (page: Page) => page.getByRole('button', { name: 'Previous slides' })
    const next = (page: Page) => page.getByRole('button', { name: 'Next slides' })
    const caption = (page: Page, text: string) => group(page).getByText(text, { exact: true })

    test('pages forward, disables at the ends and returns through a dot', async ({ page }) => {
      await open(page, '/about')
      await scrollToTop(page, group(page), 120)
      await expect(prev(page)).toHaveAttribute('aria-disabled', 'true')
      await expect(prev(page)).toBeDisabled()
      await expect(next(page)).not.toHaveAttribute('aria-disabled', 'true')
      await expect(group(page).getByRole('button', { name: /^Go to page/ })).toHaveCount(2)
      await expect(group(page).getByRole('button', { name: 'Go to page 1' })).toHaveAttribute(
        'aria-current',
        'true',
      )
      await expect(caption(page, 'Demo day')).toBeInViewport({ ratio: 1 })
      await expect(caption(page, 'Release day')).not.toBeInViewport()

      await next(page).click()
      await expect(caption(page, 'Release day')).toBeInViewport({ ratio: 1 })
      await expect(caption(page, 'Team week, Porto')).not.toBeInViewport()
      await expect(next(page)).toHaveAttribute('aria-disabled', 'true')
      await expect(prev(page)).not.toHaveAttribute('aria-disabled', 'true')
      await expect(group(page).getByRole('button', { name: 'Go to page 2' })).toHaveAttribute(
        'aria-current',
        'true',
      )

      await group(page).getByRole('button', { name: 'Go to page 1' }).click()
      await expect(caption(page, 'Team week, Porto')).toBeInViewport({ ratio: 1 })
      await expect(caption(page, 'Release day')).not.toBeInViewport()
      await expect(prev(page)).toHaveAttribute('aria-disabled', 'true')
    })

    test('the previous arrow goes back a page', async ({ page }) => {
      await open(page, '/about')
      await scrollToTop(page, group(page), 120)
      await next(page).click()
      await expect(caption(page, 'Release day')).toBeInViewport({ ratio: 1 })
      await prev(page).click()
      await expect(caption(page, 'Team week, Porto')).toBeInViewport({ ratio: 1 })
      await expect(caption(page, 'Release day')).not.toBeInViewport()
      await expect(prev(page)).toHaveAttribute('aria-disabled', 'true')
      await expect(group(page).getByRole('button', { name: 'Go to page 1' })).toHaveAttribute(
        'aria-current',
        'true',
      )
    })

    test('the right arrow key moves a focused carousel', async ({ page }) => {
      await open(page, '/about')
      await scrollToTop(page, group(page), 120)
      const slides = group(page).locator('[tabindex="0"]').first()
      await slides.focus()
      await page.keyboard.press('ArrowRight')
      await expect(caption(page, 'Release day')).toBeInViewport({ ratio: 1 })
      await expect(caption(page, 'Team week, Porto')).not.toBeInViewport()
      await expect(next(page)).toHaveAttribute('aria-disabled', 'true')
    })
  })
})
