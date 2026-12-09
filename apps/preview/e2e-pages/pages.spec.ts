import { expect, type Page, test } from '@playwright/test'
import { guardErrors, hydrated } from '../e2e/helpers'

// The base path the export was built with (the Makefile's `PAGES_BASE_PATH`).
const BASE = process.env.PAGES_BASE_PATH ?? '/kemo-design-system'

const errors = guardErrors(test)

const open = async (page: Page, path: string) => {
  await page.goto(path)
  await hydrated(page)
}

test('the home page loads, is styled and logs no error', async ({ page }) => {
  await open(page, `${BASE}/`)
  const fontFamily = await page.evaluate(() => getComputedStyle(document.body).fontFamily)
  expect(fontFamily).toContain('DM Sans')
})

test('the base path and a page without a trailing slash reach their pages', async ({ page }) => {
  await open(page, BASE)
  await expect(page).toHaveURL(`${BASE}/`)
  await open(page, `${BASE}/dashboard`)
  await expect(page).toHaveURL(`${BASE}/dashboard/`)
  await expect(page.getByRole('main')).toBeVisible()
})

test('the blog redirects in the browser to the editorial list', async ({ page }) => {
  await page.goto(`${BASE}/blog/`)
  await expect(page).toHaveURL(`${BASE}/blog/editorial-list/`)
})

test('a panel link navigates client-side and stays under the base path', async ({ page }) => {
  await open(page, `${BASE}/`)
  const marker = await page.evaluate(() => {
    ;(window as unknown as { __kept: boolean }).__kept = true
    return true
  })
  expect(marker).toBe(true)
  await page.getByTestId('preview-panel-trigger').click()
  const dialog = page.getByRole('dialog')
  await dialog.getByRole('link', { name: 'Buttons', exact: true }).click()
  await expect(page).toHaveURL(`${BASE}/components/buttons/`)
  await expect(page.getByRole('heading', { level: 1, name: 'Components' })).toBeVisible()
  // The document was not reloaded.
  expect(await page.evaluate(() => (window as unknown as { __kept?: boolean }).__kept)).toBe(true)
  // The pathname ends in a slash here, the link's href does not: the page you are on is still marked.
  await page.getByTestId('preview-panel-trigger').click()
  await expect(dialog.getByRole('link', { name: 'Buttons', exact: true })).toHaveAttribute(
    'aria-current',
    'page',
  )
})

test('the site nav marks the page you are on', async ({ page }) => {
  await open(page, `${BASE}/blank/site/`)
  const nav = page.getByRole('navigation', { name: 'Site' })
  await expect(nav.getByRole('link', { name: 'Starter', exact: true })).toHaveAttribute(
    'aria-current',
    'page',
  )
  await expect(nav.locator('[aria-current="page"]')).toHaveCount(1)
})

test('the About page loads, marks About current and "Read our story" lands on the story', async ({
  page,
}) => {
  await open(page, `${BASE}/about/`)
  await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1)
  // The desktop bar shows the Site nav; the pathname ends in a slash, the link's href does not.
  const nav = page.getByRole('navigation', { name: 'Site' })
  await expect(nav.getByRole('link', { name: 'About', exact: true })).toHaveAttribute(
    'aria-current',
    'page',
  )
  // A short viewport, so the heading is below the fold before the click.
  await page.setViewportSize({ width: 1440, height: 700 })
  const heading = page.getByRole('heading', {
    level: 2,
    name: 'Built by people who carry the pager',
  })
  await expect(heading).not.toBeInViewport()
  await page.getByRole('link', { name: 'Read our story' }).click()
  await expect(page).toHaveURL(/#story$/)
  await expect(heading).toBeInViewport()
  await expect(page.locator('#story')).toBeFocused()
  await expect
    .poll(async () => {
      const barBottom = await page
        .locator('header[data-header]')
        .evaluate((el) => el.getBoundingClientRect().bottom)
      return (await heading.evaluate((el) => el.getBoundingClientRect().top)) >= barBottom
    })
    .toBe(true)
})

test("the Site nav's Contact link leads from About to the side-by-side layout", async ({
  page,
}) => {
  await open(page, `${BASE}/about/`)
  const nav = page.getByRole('navigation', { name: 'Site' })
  // The link's href is `/contact`, which redirects to the first layout.
  await nav.getByRole('link', { name: 'Contact', exact: true }).click()
  await expect(page).toHaveURL(`${BASE}/contact/side-by-side/`)
  await expect(
    page.getByRole('heading', { level: 1, name: 'Talk to the people who build Kemo' }),
  ).toBeVisible()
})

test('the Contact page redirects in the browser to the side-by-side layout', async ({ page }) => {
  await page.goto(`${BASE}/contact/`)
  await expect(page).toHaveURL(`${BASE}/contact/side-by-side/`)
})

test('the Contact page reads its topic from the URL and marks Contact current', async ({
  page,
}) => {
  await open(page, `${BASE}/contact/self-service/?topic=security`)
  const main = page.getByRole('main')
  await expect(main.getByRole('combobox', { name: 'Topic' })).toHaveText('Security')
  await expect(main.getByText('Security replies within four hours.', { exact: true })).toBeVisible()
  // A page under the nav item's href: the path is `/contact/self-service/`, the href `/contact`.
  const nav = page.getByRole('navigation', { name: 'Site' })
  await expect(nav.getByRole('link', { name: 'Contact', exact: true })).toHaveAttribute(
    'aria-current',
    'page',
  )
  await expect(nav.locator('[aria-current="page"]')).toHaveCount(1)
})

test('the Careers page applies its filters from the URL and keeps the base path as they change', async ({
  page,
}) => {
  await open(page, `${BASE}/careers/?team=engineering`)
  const main = page.getByRole('main')
  // The count as drawn, not its copy in the hidden status line.
  const count = main.getByText(/^\d+ of \d+ roles$/).and(page.locator(':not([role="status"])'))
  const team = main.getByRole('combobox', { name: 'Team', exact: true })
  const location = main.getByRole('combobox', { name: 'Location', exact: true })
  // The prerendered page has no query: the filters apply once the browser has read it.
  await expect(team).toHaveText('Engineering')
  await expect(count).toHaveText('3 of 8 roles')

  await location.click()
  await page.getByRole('option', { name: 'Europe', exact: true }).click()
  // The select hands focus back to its trigger a frame after an option is chosen.
  await expect(location).toBeFocused()
  await expect(page).toHaveURL(`${BASE}/careers/?team=engineering&location=europe`)
  await expect(count).toHaveText('2 of 8 roles')

  // With no filter left the address is the page's own path, base path and trailing slash kept.
  await main.getByRole('button', { name: 'Clear filters', exact: true }).click()
  await expect(page).toHaveURL(`${BASE}/careers/`)
  await expect(
    main.getByText('8 open roles', { exact: true }).and(page.locator(':not([role="status"])')),
  ).toBeVisible()
})

test('a Careers role’s page loads and marks Careers current', async ({ page }) => {
  await open(page, `${BASE}/careers/senior-platform-engineer/`)
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Senior Platform Engineer')
  // The pathname is `/careers/senior-platform-engineer/`, the nav item's href `/careers`.
  const nav = page.getByRole('navigation', { name: 'Site' })
  await expect(nav.getByRole('link', { name: 'Careers', exact: true })).toHaveAttribute(
    'aria-current',
    'page',
  )
  await expect(nav.locator('[aria-current="page"]')).toHaveCount(1)
})

test("the Site nav's Careers link leads from About to the Careers page", async ({ page }) => {
  await open(page, `${BASE}/about/`)
  const nav = page.getByRole('navigation', { name: 'Site' })
  await nav.getByRole('link', { name: 'Careers', exact: true }).click()
  await expect(page).toHaveURL(`${BASE}/careers/`)
  await expect(
    page.getByRole('heading', { level: 1, name: 'Help teams ship without holding their breath' }),
  ).toBeVisible()
})

test('the forum search reads its text from the URL', async ({ page }) => {
  await open(page, `${BASE}/forum/boards/?q=crd`)
  await expect(page.getByRole('searchbox', { name: 'Search topics' })).toHaveValue('crd')
})

test('a created forum topic opens on its page', async ({ page }) => {
  await open(page, `${BASE}/forum/boards/new/`)
  const main = page.getByRole('main')
  const title = 'Pinning the schema browser open by default'
  await main.getByRole('textbox', { name: 'Title' }).fill(title)
  const category = main.getByRole('combobox', { name: 'Category' })
  await category.click()
  await page.getByRole('option', { name: 'Kemo Console', exact: true }).click()
  // The select hands focus back to its trigger a frame after an option is chosen.
  await expect(category).toBeFocused()
  await main.getByRole('textbox', { name: 'Body' }).fill('Written by the smoke suite.')
  await main.getByRole('button', { name: 'Post topic', exact: true }).click()

  await expect(page).toHaveURL(new RegExp(`${BASE}/forum/boards/t/\\?slug=[a-z0-9-]+-\\d+$`))
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(title)
})

test('a created deployment opens, and its YAML tab shows the editor', async ({ page }) => {
  await open(page, `${BASE}/deployments/new/`)
  await expect(page.getByRole('textbox', { name: /yaml/i })).toBeVisible()
  await page.getByRole('button', { name: 'Create', exact: true }).click()

  await expect(page).toHaveURL(
    `${BASE}/deployments/created/?cluster=prod-us-east&namespace=checkout&name=my-app`,
  )
  await expect(page.getByRole('heading', { level: 1, name: 'my-app' })).toBeVisible()
  await page.getByRole('tab', { name: 'YAML', exact: true }).click()
  await expect(page).toHaveURL(/&tab=yaml$/)
  await expect(page.getByRole('textbox', { name: /yaml/i })).toBeVisible()
})

test('the list menu opens a created deployment on its YAML tab', async ({ page }) => {
  await open(page, `${BASE}/deployments/new/`)
  await page.getByRole('button', { name: 'Create', exact: true }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'my-app' })).toBeVisible()
  // The breadcrumb is a client-side link, so the created Deployment stays in the state.
  await page.getByRole('link', { name: 'Deployments', exact: true }).first().click()
  await expect(page).toHaveURL(`${BASE}/deployments/`)
  // The list is paged and sorted by name, so narrow it to the new row.
  await page.getByRole('searchbox', { name: 'Search deployments' }).fill('my-app')
  await page.getByRole('button', { name: 'Actions for my-app' }).click()
  await page.getByRole('menuitem', { name: 'Edit YAML' }).click()

  await expect(page).toHaveURL(/\/deployments\/created\/\?.*name=my-app&tab=yaml$/)
  await expect(page.getByRole('heading', { level: 1, name: 'my-app' })).toBeVisible()
  await expect(page.getByRole('tab', { name: 'YAML', exact: true })).toHaveAttribute(
    'aria-selected',
    'true',
  )
})

test('the error boundary shows the status page', async ({ page }) => {
  errors.expect('intentional render error')
  await page.goto(`${BASE}/errors/throw/`)
  await expect(
    page.getByRole('heading', { level: 1, name: 'Something went wrong on our side.' }),
  ).toBeVisible()
})

test('an unknown address answers 404 with the not-found page', async ({ page, baseURL }) => {
  // The browser logs that the document itself came back 404: the status under test.
  errors.expect(`status of 404 (Not Found) [${baseURL}${BASE}/nope/]`)
  const response = await page.goto(`${BASE}/nope/`)
  expect(response?.status()).toBe(404)
  await expect(
    page.getByRole('heading', { level: 1, name: "There's nothing at this address." }),
  ).toBeVisible()
})

// The root-relative links inside `scope` (a CSS selector) whose href is not under the base path.
const linksOutsideBase = (page: Page, scope: string) =>
  page.$$eval(
    `${scope} a[href^="/"]`,
    (links, base) =>
      links
        .map((link) => link.getAttribute('href') ?? '')
        .filter((href) => href !== base && !href.startsWith(`${base}/`)),
    BASE,
  )

for (const path of [
  `${BASE}/`,
  `${BASE}/forum/boards/t/schema-browser-crd/`,
  `${BASE}/deployments/prod-us-east/checkout/checkout-api/`,
  `${BASE}/nope/`,
]) {
  test(`no root-relative link leaves the base path on ${path}`, async ({ page, baseURL }) => {
    if (path.endsWith('/nope/')) errors.expect(`status of 404 (Not Found) [${baseURL}${path}]`)
    await open(page, path)
    expect(await linksOutsideBase(page, 'body')).toEqual([])
  })
}

test('no link in the preview panel leaves the base path', async ({ page }) => {
  await open(page, `${BASE}/`)
  await page.getByTestId('preview-panel-trigger').click()
  const links = page.getByRole('dialog').locator(`a[href^="${BASE}/"]`)
  await expect(links.first()).toBeVisible()
  // Every link of the panel is under the base path, so the check below has something to examine.
  expect(await links.count()).toBe(await page.getByRole('dialog').getByRole('link').count())
  expect(await linksOutsideBase(page, '[role="dialog"]')).toEqual([])
})

test('a reference image loads', async ({ page }) => {
  await open(page, `${BASE}/components/data-display/`)
  const image = page.locator('img[src*="/reference/"]').first()
  await expect(image).toBeVisible()
  await expect
    .poll(() => image.evaluate((img: HTMLImageElement) => img.naturalWidth))
    .toBeGreaterThan(0)
})
