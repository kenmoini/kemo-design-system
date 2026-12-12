import { expect, test } from '@playwright/test'
import { componentGroups, sectionId } from '../src/lib/component-groups'
import { guardErrors, hydrated, open } from './helpers'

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

      // The route strip is the tablist that links to the groups; the Navigation page has more below.
      const strip = page
        .getByTestId('component-tabs')
        .getByRole('tablist')
        .filter({ has: page.locator('a[href="/components/buttons"]') })
      await expect(strip.getByRole('tab')).toHaveCount(GROUPS.length)
      await expect(strip.getByRole('tab', { name: group.tab, exact: true })).toHaveAttribute(
        'aria-selected',
        'true',
      )
      await expect(strip.locator('[role="tab"][aria-selected="true"]')).toHaveCount(1)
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

  for (const { id, sections } of componentGroups) {
    const titles = sections.map((s) => s.title)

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

  test('/components/overlays a success toast shows its title and closes', async ({ page }) => {
    await open(page, '/components/overlays')

    await page.getByRole('button', { name: 'Success toast', exact: true }).click()
    const toast = page.getByRole('status').filter({ hasText: 'Changes saved' })
    await expect(toast).toBeVisible()

    await toast.getByRole('button').click()
    await expect(toast).toHaveCount(0)
  })

  test('/components/overlays the loading toast resolves to success', async ({ page }) => {
    await open(page, '/components/overlays')

    await page.getByRole('button', { name: 'Loading toast', exact: true }).click()
    await expect(page.getByRole('status').filter({ hasText: 'Deploying' })).toBeVisible()

    const done = page.getByRole('status').filter({ hasText: 'Deployed' })
    await expect(done).toBeVisible({ timeout: 6000 })
    await expect(page.getByRole('status').filter({ hasText: 'Deploying' })).toHaveCount(0)

    await done.getByRole('button').click()
    await expect(done).toHaveCount(0)
  })

  test('/components/overlays a dialog opens by its title and returns focus on Escape', async ({
    page,
  }) => {
    await open(page, '/components/overlays')

    const trigger = page.getByRole('button', { name: 'Open dialog (md)', exact: true })
    await trigger.click()
    await expect(page.getByRole('dialog', { name: 'Dialog (md)', exact: true })).toBeVisible()

    await page.keyboard.press('Escape')
    await expect(page.getByRole('dialog')).toHaveCount(0)
    await expect(trigger).toBeFocused()
  })

  test('/components/pickers the date picker opens on its fixed month', async ({ page }) => {
    await open(page, '/components/pickers')

    const section = page.locator('section', { has: page.locator('h2#date-picker') })
    await section.getByRole('button', { name: 'Open calendar (single)', exact: true }).click()

    const calendar = page.getByRole('application', { name: 'calendar' })
    await expect(calendar).toBeVisible()
    await expect(calendar.getByText('December 2026').first()).toBeVisible()

    // The picker's value is selected; choosing another day writes it to the input.
    const day = (n: number) =>
      calendar.getByRole('gridcell', { name: new RegExp(`December ${n}, 2026`) })
    await expect(day(5)).toHaveAttribute('aria-selected', 'true')
    await expect(day(5).getByRole('button')).toHaveAttribute('data-selected', '')
    await day(12).getByRole('button').click()
    await expect(section.getByRole('textbox').first()).toHaveValue('12/12/2026')
  })

  test('/components/pickers the vertical slider stays upright', async ({ page }) => {
    await open(page, '/components/pickers')

    const slider = page.locator(
      '[data-scope="slider"][data-part="root"][data-orientation="vertical"]',
    )
    await expect(slider).toHaveCount(1)
    const box = (await slider.boundingBox())!
    expect(box.height).toBeGreaterThan(box.width)
  })

  test('every reference page renders on a dark page background', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'dark' })
    for (const group of componentGroups) {
      await page.goto(`/components/${group.id}`)
      await hydrated(page)

      await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
      const luminance = await page.evaluate(() => {
        const [r, g, b] = getComputedStyle(document.body)
          .backgroundColor.match(/[\d.]+/g)!
          .map(Number)
        return (0.2126 * r! + 0.7152 * g! + 0.0722 * b!) / 255
      })
      expect(luminance, group.id).toBeLessThan(0.2)
    }
  })

  test('/components/surfaces the accordion opens a second item', async ({ page }) => {
    await open(page, '/components/surfaces')

    const section = page.locator('section', { has: page.locator('h2#accordion') })
    const first = section.getByRole('button', { name: 'Shipping', exact: true })
    const second = section.getByRole('button', { name: 'Returns', exact: true })
    await expect(first).toHaveAttribute('aria-expanded', 'true')
    await expect(second).toHaveAttribute('aria-expanded', 'false')

    await second.click()
    await expect(second).toHaveAttribute('aria-expanded', 'true')
    await expect(section.getByText('Items can be sent back within 30 days.')).toBeVisible()
  })

  test('/components/surfaces the collapsible toggles its content', async ({ page }) => {
    await open(page, '/components/surfaces')

    const section = page.locator('section', { has: page.locator('h2#collapsible') })
    const trigger = section.getByRole('button', { name: 'Advanced options', exact: true })
    const content = section.getByText('Delimiter and system events are included.')
    await expect(trigger).toHaveAttribute('aria-expanded', 'false')
    await expect(content).toBeHidden()

    await trigger.click()
    await expect(trigger).toHaveAttribute('aria-expanded', 'true')
    await expect(content).toBeVisible()

    await trigger.click()
    await expect(trigger).toHaveAttribute('aria-expanded', 'false')
    await expect(content).toBeHidden()
  })

  test('/components/surfaces the splitter separator moves with the keyboard', async ({ page }) => {
    await open(page, '/components/surfaces')

    const section = page.locator('section', { has: page.locator('h2#splitter') })
    const separator = section.getByRole('separator').first()
    const before = await separator.getAttribute('aria-valuenow')
    expect(before).not.toBeNull()

    await separator.focus()
    await page.keyboard.press('ArrowRight')
    await expect(separator).not.toHaveAttribute('aria-valuenow', before!)
  })

  test('/components/data-display the carousel moves to the second slide', async ({ page }) => {
    await open(page, '/components/data-display')

    const section = page.locator('section', { has: page.locator('h2#carousel') })
    const indicators = section.getByRole('button', { name: /^Go to slide/ })
    await expect(indicators).toHaveCount(3)
    await expect(indicators.nth(0)).toHaveAttribute('data-current', '')

    await section.getByRole('button', { name: 'Next slide', exact: true }).click()
    await expect(indicators.nth(1)).toHaveAttribute('data-current', '')
    await expect(indicators.nth(0)).not.toHaveAttribute('data-current', '')
  })

  test('/components/data-display the clipboard copy button confirms', async ({ page, context }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write'])
    await open(page, '/components/data-display')

    const section = page.locator('section', { has: page.locator('h2#clipboard') })
    const trigger = section.getByRole('button', { name: /^Cop(y|ied) to clipboard$/ })
    await expect(trigger).not.toHaveAttribute('data-copied', '')

    await trigger.click()
    await expect(trigger).toHaveAttribute('data-copied', '')
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
      'npm install @kenmoini/ui',
    )
  })

  test('/components/data-display badges and code pick up their colour palette', async ({
    page,
  }) => {
    await open(page, '/components/data-display')

    const section = page.locator('section', { has: page.locator('h2#badge') })
    const colour = (name: string) =>
      section
        .locator('div', { hasText: new RegExp(`^${name}$`) })
        .last()
        .evaluate((node) => getComputedStyle(node).color)
    expect(await colour('orange')).not.toBe(await colour('gray'))
    expect(await colour('red')).not.toBe(await colour('gray'))

    const code = page.locator('section', { has: page.locator('h2#code') })
    const codeColour = (name: string) =>
      code
        .locator('code', { hasText: new RegExp(`^${name}$`) })
        .evaluate((node) => getComputedStyle(node).color)
    expect(await codeColour('orange')).not.toBe(await codeColour('gray'))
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
