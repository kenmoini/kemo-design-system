import { expect, test } from '@playwright/test'
import { componentGroups, sectionId } from '../src/lib/component-groups'
import { guardErrors, open } from './helpers'

const GROUPS = [
  { id: 'buttons', tab: 'Buttons', panel: 'Buttons' },
  { id: 'forms', tab: 'Forms', panel: 'Forms' },
  { id: 'pickers', tab: 'Pickers', panel: 'Pickers' },
  { id: 'overlays', tab: 'Overlays', panel: 'Overlays' },
  { id: 'navigation', tab: 'Navigation', panel: 'Navigation' },
  { id: 'data-display', tab: 'Data', panel: 'Data display' },
  { id: 'surfaces', tab: 'Surfaces', panel: 'Surfaces' },
  { id: 'typography', tab: 'Type', panel: 'Typography' },
  { id: 'layout', tab: 'Layout', panel: 'Layout' },
]

test.describe('component reference pages', () => {
  const errors = guardErrors(test)

  for (const group of GROUPS) {
    const route = `/components/${group.id}`

    test(`${route} renders one h1 "Components" and marks its tab`, async ({ page }) => {
      const response = await page.goto(route)

      expect(response?.status()).toBe(200)
      await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1)
      await expect(page.getByRole('heading', { level: 1, name: 'Components' })).toBeVisible()
      await expect(page).toHaveTitle(new RegExp(`^${group.tab} · Components`))

      await expect(page.getByRole('tab')).toHaveCount(GROUPS.length)
      await expect(page.getByRole('tab', { name: group.tab, exact: true })).toHaveAttribute(
        'aria-selected',
        'true',
      )
      await expect(page.locator('main [role="tab"][aria-selected="true"]')).toHaveCount(1)
    })

    test(`${route} has no horizontal scroll at 375px`, async ({ page }) => {
      await page.setViewportSize({ width: 375, height: 812 })
      await open(page, route)

      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(375)
    })
  }

  test('the tab strip links to the nine groups in order', async ({ page }) => {
    await open(page, '/components/buttons')

    const links = page.locator('main a[href^="/components/"]')
    await expect(links).toHaveText(GROUPS.map((group) => group.tab))
    await expect(links).toHaveCount(9)
  })

  test('the rail shows from lg up and is hidden below', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 })
    await open(page, '/components/forms')
    await expect(page.getByRole('navigation', { name: /on this page/i })).toBeVisible()

    await page.setViewportSize({ width: 800, height: 800 })
    await expect(page.getByRole('navigation', { name: /on this page/i })).toBeHidden()
  })

  test('/components redirects to /components/buttons', async ({ page }) => {
    await page.goto('/components')

    await expect(page).toHaveURL(/\/components\/buttons$/)
  })

  test('an unknown group is a 404', async ({ page }) => {
    // The browser logs the failed document load of the 404 itself.
    errors.expect('status of 404')
    const response = await page.goto('/components/nope')

    expect(response?.status()).toBe(404)
  })

  for (const id of ['buttons', 'forms']) {
    const titles = componentGroups.find((group) => group.id === id)!.sections.map((s) => s.title)

    test(`/components/${id} has one section per registry entry, in order`, async ({ page }) => {
      await open(page, `/components/${id}`)

      const headings = page.locator('main section > h2').filter({ hasNotText: /^On this page$/i })
      await expect(headings).toHaveText(titles)
      await expect(page.locator('main h2').filter({ hasNotText: /^On this page$/i })).toHaveCount(
        titles.length,
      )
    })

    test(`/components/${id} rail links the same names to existing anchors`, async ({ page }) => {
      await page.setViewportSize({ width: 1280, height: 800 })
      await open(page, `/components/${id}`)

      const links = page.getByRole('navigation', { name: /on this page/i }).getByRole('link')
      await expect(links).toHaveText(titles)
      const hrefs = await links.evaluateAll((nodes) => nodes.map((n) => n.getAttribute('href')))
      expect(hrefs).toEqual(titles.map((title) => `#${sectionId(title)}`))
      for (const title of titles) {
        await expect(page.locator(`main h2#${sectionId(title)}`)).toHaveCount(1)
      }
    })
  }

  test('/components/forms file upload lists a chosen file by name', async ({ page }) => {
    await open(page, '/components/forms')

    const section = page.locator('section', { has: page.locator('h2#file-upload') })
    const png = Buffer.from(
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
      'base64',
    )
    await section
      .locator('input[type="file"]')
      .first()
      .setInputFiles({ name: 'avatar.png', mimeType: 'image/png', buffer: png })

    await expect(section.getByRole('list')).toContainText('avatar.png')
  })

  test('the panel lists the nine groups in order', async ({ page }) => {
    await open(page, '/')
    await page.getByTestId('preview-panel-trigger').click()
    const dialog = page.getByRole('dialog')
    await expect(dialog).toBeVisible()

    for (const group of GROUPS) {
      await expect(dialog.locator(`a[href="/components/${group.id}"]`)).toHaveText(group.panel)
    }
    const hrefs = await dialog
      .locator('a[href^="/components/"]')
      .evaluateAll((links) => links.map((link) => link.getAttribute('href')))
    expect(hrefs).toEqual(GROUPS.map((group) => `/components/${group.id}`))
  })
})
