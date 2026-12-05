import { expect, type Page, test } from '@playwright/test'
import { guardErrors, hydrated } from '../e2e/helpers'

const BASE = '/kemo-design-system'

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
  const links = page.getByRole('dialog').getByRole('link')
  await expect(links.first()).toBeVisible()
  expect(await links.count()).toBeGreaterThan(0)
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
