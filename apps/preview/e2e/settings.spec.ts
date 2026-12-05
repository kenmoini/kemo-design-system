import { expect, type Locator, type Page, test } from '@playwright/test'
import { guardErrors, hydrated, open } from './helpers'

// The five tabs, their URLs and the first card each one shows.
const TABS = [
  { label: 'Profile', href: '/settings', card: 'Profile' },
  { label: 'Appearance', href: '/settings/appearance', card: 'Appearance' },
  { label: 'Security', href: '/settings/security', card: 'Two-step verification' },
  { label: 'Notifications', href: '/settings/notifications', card: 'Delivery' },
  { label: 'Data', href: '/settings/data', card: 'Export' },
] as const

// A 1×1 PNG.
const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  'base64',
)

/** A settings card, found by its title (an `h2`). */
const cardOf = (page: Page, title: string) =>
  page
    .locator('.card__root')
    .filter({ has: page.getByRole('heading', { level: 2, name: title, exact: true }) })

/** The strip of tab links under the page header. */
const tabStrip = (page: Page) =>
  page.getByRole('tablist').filter({ has: page.locator('a[href="/settings/appearance"]') })

/** A toast, by its title (a toast is a `status` named by its title). */
const toast = (page: Page, title: string) => page.getByRole('status', { name: title, exact: true })

/**
 * Asserts the toast, then closes it with its close button: a later toast assertion cannot match
 * it, and nothing is clicked through it. Toasts are never left to time out.
 */
async function closeToast(page: Page, title: string) {
  const shown = toast(page, title)
  await expect(shown).toBeVisible()
  await shown.getByRole('button', { name: 'Dismiss notification' }).click()
  await expect(shown).toHaveCount(0)
}

/** Edits the Display name in place and commits it with Enter. */
async function editDisplayName(card: Locator, value: string) {
  await card.getByLabel('Edit display name').click()
  const input = card.getByRole('textbox', { name: 'Display name' })
  // Focus moves from the preview into the input a frame later.
  await expect(input).toBeFocused()
  await input.fill(value)
  await input.press('Enter')
  await expect(input).toBeHidden()
}

/** Relative luminance (0–1) of the body's computed background. */
const bodyLuminance = (page: Page) =>
  page.evaluate(() => {
    const [r, g, b] = getComputedStyle(document.body)
      .backgroundColor.match(/[\d.]+/g)!
      .map(Number)
    return (0.2126 * r! + 0.7152 * g! + 0.0722 * b!) / 255
  })

test.describe('settings demo', () => {
  const errors = guardErrors(test)

  test.describe('shell', () => {
    for (const tab of TABS) {
      test(`${tab.href} has one h1 and marks its tab and the side nav item`, async ({ page }) => {
        const response = await page.goto(tab.href)
        await hydrated(page)

        expect(response?.status()).toBe(200)
        await expect(page).toHaveTitle(new RegExp(`^Settings · ${tab.label}`))
        await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1)
        await expect(page.getByRole('heading', { level: 1, name: 'Settings' })).toBeVisible()

        const strip = tabStrip(page)
        await expect(strip.getByRole('tab')).toHaveCount(TABS.length)
        await expect(strip.getByRole('tab', { name: tab.label, exact: true })).toHaveAttribute(
          'aria-selected',
          'true',
        )
        await expect(strip.locator('[role="tab"][aria-selected="true"]')).toHaveCount(1)
        await expect(cardOf(page, tab.card)).toBeVisible()

        const nav = page.getByRole('navigation', { name: 'Primary' })
        await expect(nav.getByRole('link', { name: 'Settings', exact: true })).toHaveAttribute(
          'aria-current',
          'page',
        )
        await expect(nav.locator('[aria-current="page"]')).toHaveCount(1)
      })

      test(`${tab.href} has no horizontal scroll at 375px`, async ({ page }) => {
        await page.setViewportSize({ width: 375, height: 812 })
        await open(page, tab.href)

        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(375)
      })
    }

    test('the five tabs are links, each to its own URL', async ({ page }) => {
      await open(page, '/settings')
      const strip = tabStrip(page)

      await expect(strip.getByRole('tab')).toHaveText(TABS.map((tab) => tab.label))
      for (const tab of TABS) {
        await expect(strip.getByRole('tab', { name: tab.label, exact: true })).toHaveAttribute(
          'href',
          tab.href,
        )
      }
      // Through every tab and back to Profile.
      for (const tab of [...TABS.slice(1), TABS[0]]) {
        const link = strip.getByRole('tab', { name: tab.label, exact: true })
        await link.click()
        await expect(page).toHaveURL(new RegExp(`${tab.href}$`))
        await expect(link).toHaveAttribute('aria-selected', 'true')
        await expect(cardOf(page, tab.card)).toBeVisible()
      }
    })

    for (const path of ['/settings/nope', '/settings/security/extra']) {
      test(`${path} is a 404`, async ({ page }) => {
        // The browser logs the failed document load of the 404 itself.
        errors.expect('status of 404')
        const response = await page.goto(path)

        expect(response?.status()).toBe(404)
      })
    }

    test('every tab renders on a dark page background', async ({ page }) => {
      await page.emulateMedia({ colorScheme: 'dark' })
      for (const tab of TABS) {
        await open(page, tab.href)

        await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
        expect(await bodyLuminance(page), tab.href).toBeLessThan(0.2)
      }
    })
  })

  test.describe('state', () => {
    test('a draft display name survives a tab change and is gone after a reload', async ({
      page,
    }) => {
      await open(page, '/settings')
      const card = cardOf(page, 'Profile')
      const name = card.getByLabel('Edit display name')
      await editDisplayName(card, 'Ken M.')
      await expect(name).toHaveText('Ken M.')

      await tabStrip(page).getByRole('tab', { name: 'Appearance', exact: true }).click()
      await expect(page).toHaveURL(/\/settings\/appearance$/)
      await expect(cardOf(page, 'Appearance')).toBeVisible()
      await tabStrip(page).getByRole('tab', { name: 'Profile', exact: true }).click()
      await expect(page).toHaveURL(/\/settings$/)
      await expect(name).toHaveText('Ken M.')
      // Still a draft: it was never saved.
      await expect(card.getByRole('button', { name: 'Save profile' })).not.toHaveAttribute(
        'aria-disabled',
      )

      await page.reload()
      await hydrated(page)
      await expect(name).toHaveText('Ken Moini')
    })

    test("the Export card's advanced options survive a tab change", async ({ page }) => {
      await open(page, '/settings/data')
      const card = cardOf(page, 'Export')
      const advanced = card.getByRole('button', { name: 'Advanced options' })
      const semicolon = card.getByRole('radio', { name: 'Semicolon', exact: true })
      const systemEvents = card.getByRole('switch', { name: 'Include system events' })
      await advanced.click()
      await card.getByText('Semicolon', { exact: true }).click()
      await card.getByText('Include system events', { exact: true }).click()
      await expect(semicolon).toBeChecked()
      await expect(systemEvents).toBeChecked()

      await tabStrip(page).getByRole('tab', { name: 'Profile', exact: true }).click()
      await expect(cardOf(page, 'Profile')).toBeVisible()
      await tabStrip(page).getByRole('tab', { name: 'Data', exact: true }).click()
      await advanced.click()

      await expect(semicolon).toBeChecked()
      await expect(systemEvents).toBeChecked()
    })
  })

  test.describe('profile', () => {
    test('Save shows "Profile saved", and the toast closes', async ({ page }) => {
      await open(page, '/settings')
      const card = cardOf(page, 'Profile')
      const save = card.getByRole('button', { name: 'Save profile' })
      const website = card.getByRole('textbox', { name: 'Website' })
      await expect(save).toHaveAttribute('aria-disabled', 'true')

      await website.fill('kemo.dev')
      await expect(save).not.toHaveAttribute('aria-disabled')
      await save.click()

      await closeToast(page, 'Profile saved')
      await expect(save).toHaveAttribute('aria-disabled', 'true')
      await expect(website).toHaveValue('kemo.dev')
    })

    test('a name with "fail" is refused inline and by toast, and nothing is saved', async ({
      page,
    }) => {
      await open(page, '/settings')
      const card = cardOf(page, 'Profile')
      const save = card.getByRole('button', { name: 'Save profile' })
      await expect(card.getByRole('alert')).toHaveCount(0)

      await editDisplayName(card, 'Ken fail')
      await save.click()

      await expect(card.getByRole('alert')).toContainText(
        'Could not save your profile: the demo refuses a display name or website that contains "fail".',
      )
      await closeToast(page, 'Could not save profile')
      // Nothing was saved: the card still differs from the saved profile, and Reset shows that.
      await expect(save).not.toHaveAttribute('aria-disabled')
      await card.getByRole('button', { name: 'Reset' }).click()
      await expect(card.getByLabel('Edit display name')).toHaveText('Ken Moini')
      await expect(card.getByRole('alert')).toHaveCount(0)
      await expect(save).toHaveAttribute('aria-disabled', 'true')
    })

    test('an empty display name shows the field error', async ({ page }) => {
      await open(page, '/settings')
      const card = cardOf(page, 'Profile')

      await editDisplayName(card, '')
      await card.getByRole('button', { name: 'Save profile' }).click()

      await expect(card.getByText('Enter a display name.', { exact: true })).toBeVisible()
      await closeToast(page, 'Could not save profile')
    })

    test('Reset puts the last saved values back', async ({ page }) => {
      await open(page, '/settings')
      const card = cardOf(page, 'Profile')
      const save = card.getByRole('button', { name: 'Save profile' })
      const reset = card.getByRole('button', { name: 'Reset' })
      const website = card.getByRole('textbox', { name: 'Website' })
      const name = card.getByLabel('Edit display name')
      await expect(reset).toHaveAttribute('aria-disabled', 'true')

      await website.fill('kemo.dev')
      await save.click()
      await closeToast(page, 'Profile saved')

      await website.fill('other.example')
      await editDisplayName(card, 'Someone else')
      await expect(reset).not.toHaveAttribute('aria-disabled')
      await reset.click()

      await expect(website).toHaveValue('kemo.dev')
      await expect(name).toHaveText('Ken Moini')
      await expect(save).toHaveAttribute('aria-disabled', 'true')
      await expect(reset).toHaveAttribute('aria-disabled', 'true')
    })

    test('a 3 MB PNG is refused and a small PNG is shown at once', async ({ page }) => {
      await open(page, '/settings')
      const card = cardOf(page, 'Profile')
      const input = card.locator('input[type="file"]')
      const picture = card.getByRole('img', { name: 'Profile picture' })
      const refused = card.getByText('Use a PNG or JPEG up to 2 MB.', { exact: true })

      await input.setInputFiles({
        name: 'large.png',
        mimeType: 'image/png',
        buffer: Buffer.alloc(3 * 1024 * 1024),
      })
      await expect(refused).toBeVisible()
      await expect(picture).toHaveCount(0)

      await input.setInputFiles({ name: 'small.png', mimeType: 'image/png', buffer: PNG })
      await expect(picture).toBeVisible()
      await expect(picture).toHaveAttribute('src', /^blob:/)
      await expect.poll(() => picture.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBe(1)
      await expect(refused).toHaveCount(0)
    })

    test('two pictures at once are refused with "Choose one picture."', async ({ page }) => {
      await open(page, '/settings')
      const card = cardOf(page, 'Profile')

      // Two files reach the zone only by a drop, and a script-made drop carries no file entries in
      // Chromium. Zag settles a drop and a pick alike (both hand it the list of files), so the two
      // files go through the zone's hidden input, which takes one file by itself.
      await card
        .locator('input[type="file"]')
        .evaluate((input: HTMLInputElement, bytes: number[]) => {
          const files = new DataTransfer()
          for (const name of ['one.png', 'two.png']) {
            files.items.add(new File([new Uint8Array(bytes)], name, { type: 'image/png' }))
          }
          input.files = files.files
          input.dispatchEvent(new Event('input', { bubbles: true }))
        }, Array.from(PNG))

      await expect(card.getByText('Choose one picture.', { exact: true })).toBeVisible()
      await expect(card.getByRole('img', { name: 'Profile picture' })).toHaveCount(0)
    })

    test('Copy confirms in place and copies the user ID', async ({ page, context }) => {
      await context.grantPermissions(['clipboard-read', 'clipboard-write'])
      await open(page, '/settings')
      const card = cardOf(page, 'Profile')
      const copy = card.getByRole('button', { name: 'Copy user ID' })
      await expect(copy).toHaveText('Copy')

      await copy.click()

      await expect(copy).toHaveText('Copied')
      await expect(card.getByRole('status').filter({ hasText: 'User ID copied' })).toHaveCount(1)
      expect(await page.evaluate(() => navigator.clipboard.readText())).toBe('usr_8f2c41')
    })

    test('an edit during the save decides both the toast and the card', async ({ page }) => {
      await open(page, '/settings')
      const card = cardOf(page, 'Profile')
      const website = card.getByRole('textbox', { name: 'Website' })
      // While a save runs the button hides its label (and so its name) behind the spinner.
      const saving = card.locator('button[data-loading]')

      await website.fill('kemo.dev')
      // The save lands 300 ms after the click. The page's clock stands still from here, so the edit
      // is made inside that window however slow the runner is; then the clock moves on 300 ms, and
      // runs freely again for the toast.
      const now = Date.now()
      await page.clock.install({ time: now })
      await page.clock.pauseAt(now + 1000)
      await card.getByRole('button', { name: 'Save profile' }).click()
      await expect(saving).toHaveCount(1)
      await website.fill('fail.example')
      await expect(saving, 'the save is still running after the edit').toHaveCount(1)
      await page.clock.runFor(300)
      await page.clock.resume()
      await expect(saving).toHaveCount(0)

      // The save took the draft as it was when it landed: refused, by toast and in the card alike.
      await expect(toast(page, 'Could not save profile')).toBeVisible()
      await expect(toast(page, 'Profile saved')).toHaveCount(0)
      await expect(card.getByRole('alert')).toContainText('contains "fail"')
      await closeToast(page, 'Could not save profile')
    })
  })

  test.describe('appearance', () => {
    const DARK_CLASS = /(^|\s)dark(\s|$)/

    test('each control changes the preview strip, and nothing outside it', async ({ page }) => {
      await open(page, '/settings/appearance')
      const card = cardOf(page, 'Appearance')
      const strip = card.getByRole('region', { name: 'Preview' })
      const deploy = strip.getByRole('button', { name: 'Deploy' })
      const row = strip.getByRole('listitem').first()
      const outside = () =>
        page.evaluate(() => ({
          html: document.documentElement.className,
          background: getComputedStyle(document.body).backgroundColor,
        }))
      const before = await outside()

      // Theme: Dark forces the strip dark.
      await expect(strip).not.toHaveClass(DARK_CLASS)
      await card.getByRole('radio', { name: 'Dark', exact: true }).click()
      await expect(strip).toHaveClass(DARK_CLASS)
      await expect(strip).toHaveCSS('color-scheme', 'dark')

      // Accent: a swatch paints the strip's button.
      await expect(deploy).toHaveCSS('background-color', 'rgb(32, 32, 32)')
      const accent = card.getByRole('button', { name: 'Accent', exact: true })
      await accent.click()
      await page.getByRole('button', { name: 'Blue', exact: true }).click()
      await expect(accent).toContainText('#2563EB')
      await page.keyboard.press('Escape')
      await expect(page.getByRole('button', { name: 'Blue', exact: true })).toBeHidden()
      await expect(deploy).toHaveCSS('background-color', 'rgb(37, 99, 235)')

      // Layout: Compact tightens the rows; Wide lets the strip fill the card.
      await expect(row).toHaveCSS('padding-top', '10px')
      await card.getByText('Compact', { exact: true }).click()
      await expect(row).toHaveCSS('padding-top', '4px')
      await expect(strip).toHaveCSS('max-width', '384px')
      await card.getByText('Wide', { exact: true }).click()
      await expect(strip).toHaveCSS('max-width', '100%')

      // Text size: two steps up from 14 px.
      await expect(strip).toHaveCSS('font-size', '14px')
      const slider = card.getByRole('slider', { name: 'Text size' })
      await slider.focus()
      await page.keyboard.press('ArrowRight')
      await page.keyboard.press('ArrowRight')
      await expect(slider).toHaveAttribute('aria-valuetext', '16 px')
      await expect(strip).toHaveCSS('font-size', '16px')

      // The console itself is as it was.
      expect(await outside()).toEqual(before)
    })

    test('Save shows "Appearance saved"', async ({ page }) => {
      await open(page, '/settings/appearance')
      const card = cardOf(page, 'Appearance')
      const save = card.getByRole('button', { name: 'Save appearance' })
      await expect(save).toHaveAttribute('aria-disabled', 'true')

      await card.getByRole('radio', { name: 'Dark', exact: true }).click()
      await save.click()

      await closeToast(page, 'Appearance saved')
      await expect(save).toHaveAttribute('aria-disabled', 'true')
    })

    test('Reset puts the saved appearance back', async ({ page }) => {
      await open(page, '/settings/appearance')
      const card = cardOf(page, 'Appearance')
      const strip = card.getByRole('region', { name: 'Preview' })
      const row = strip.getByRole('listitem').first()

      await card.getByRole('radio', { name: 'Dark', exact: true }).click()
      await card.getByText('Compact', { exact: true }).click()
      await expect(strip).toHaveClass(DARK_CLASS)
      await expect(row).toHaveCSS('padding-top', '4px')

      await card.getByRole('button', { name: 'Reset' }).click()

      await expect(card.getByRole('radio', { name: 'System', exact: true })).toHaveAttribute(
        'aria-checked',
        'true',
      )
      await expect(card.getByRole('radio', { name: /^Comfortable/ })).toBeChecked()
      await expect(strip).not.toHaveClass(DARK_CLASS)
      await expect(row).toHaveCSS('padding-top', '10px')
      await expect(card.getByRole('button', { name: 'Save appearance' })).toHaveAttribute(
        'aria-disabled',
        'true',
      )
    })
  })

  test.describe('security', () => {
    const digit = (card: Locator, n: number) =>
      card.getByRole('textbox', { name: `Digit ${n} of 6`, exact: true })
    const expectEmptyBoxes = async (card: Locator) => {
      for (let n = 1; n <= 6; n++) await expect(digit(card, n)).toHaveValue('')
    }

    test('Turn on waits for six digits, and a code ending in 0 is refused', async ({ page }) => {
      await open(page, '/settings/security')
      const card = cardOf(page, 'Two-step verification')
      const turnOn = card.getByRole('button', { name: 'Turn on', exact: true })
      await expect(turnOn).toHaveAttribute('aria-disabled', 'true')

      await digit(card, 1).click()
      await page.keyboard.type('12345')
      await expect(digit(card, 5)).toHaveValue('5')
      await expect(turnOn).toHaveAttribute('aria-disabled', 'true')

      await page.keyboard.type('0')
      await expect(turnOn).not.toHaveAttribute('aria-disabled')
      await turnOn.click()

      await expect(toast(page, 'Could not turn on two-step verification')).toBeVisible()
      await expect(
        card.getByText('That code is not right. Check your authenticator app and try again.'),
      ).toBeVisible()
      await expectEmptyBoxes(card)
      await expect(digit(card, 1)).toBeFocused()
      await closeToast(page, 'Could not turn on two-step verification')
    })

    test('123456 turns it on, and Turn off returns to the code', async ({ page }) => {
      await open(page, '/settings/security')
      const card = cardOf(page, 'Two-step verification')

      await digit(card, 1).click()
      await page.keyboard.type('123456')
      await card.getByRole('button', { name: 'Turn on', exact: true }).click()

      await expect(card.getByText('Two-step verification is on', { exact: true })).toBeVisible()
      await expect(card.getByRole('button', { name: 'Turn on', exact: true })).toHaveCount(0)
      await expect(digit(card, 1)).toHaveCount(0)
      await closeToast(page, 'Two-step verification is on')

      await card.getByRole('button', { name: 'Turn off', exact: true }).click()

      await expect(digit(card, 1)).toBeFocused()
      await expect(card.getByRole('button', { name: 'Turn on', exact: true })).toHaveAttribute(
        'aria-disabled',
        'true',
      )
      await closeToast(page, 'Two-step verification is off')
    })

    test('Cancel clears the code', async ({ page }) => {
      await open(page, '/settings/security')
      const card = cardOf(page, 'Two-step verification')
      const cancel = card.getByRole('button', { name: 'Cancel', exact: true })
      await expect(cancel).toHaveAttribute('aria-disabled', 'true')

      await digit(card, 1).click()
      await page.keyboard.type('12')
      await expect(digit(card, 2)).toHaveValue('2')
      await cancel.click()

      await expectEmptyBoxes(card)
      await expect(cancel).toHaveAttribute('aria-disabled', 'true')
    })

    test('Copy confirms the recovery codes in place', async ({ page, context }) => {
      await context.grantPermissions(['clipboard-read', 'clipboard-write'])
      await open(page, '/settings/security')
      const card = cardOf(page, 'Two-step verification')
      const copy = card.getByRole('button', { name: 'Copy recovery codes' })

      await copy.click()

      await expect(copy).toHaveText('Copied')
      await expect(
        card.getByRole('status').filter({ hasText: 'Recovery codes copied' }),
      ).toHaveCount(1)
    })

    test("a device's hover card shows its details", async ({ page }) => {
      await open(page, '/settings/security')
      const card = cardOf(page, 'Sessions')

      await card.getByRole('button', { name: 'iPhone · Safari', exact: true }).hover()

      const details = page.locator(
        '[data-scope="hover-card"][data-part="content"][data-state="open"]',
      )
      await expect(details).toBeVisible()
      await expect(details).toContainText('Safari 26.1 · Lisbon, Portugal')
      await expect(details).toContainText('Signed in 30 Nov 2026, 21:05 UTC')
    })

    test.describe('on a touch screen', () => {
      test.use({ hasTouch: true })

      test("tapping a device's name shows its details, and tapping it again hides them", async ({
        page,
      }) => {
        await open(page, '/settings/security')
        const name = cardOf(page, 'Sessions').getByRole('button', {
          name: 'iPhone · Safari',
          exact: true,
        })
        const details = page.locator(
          '[data-scope="hover-card"][data-part="content"][data-state="open"]',
        )

        await name.tap()
        await expect(details).toBeVisible()
        await expect(details).toContainText('Safari 26.1 · Lisbon, Portugal')
        await expect(details).toContainText('Signed in 30 Nov 2026, 21:05 UTC')

        await name.tap()
        await expect(details).toHaveCount(0)
      })
    })

    test("Sign out's Cancel closes the popover with focus back on Sign out", async ({ page }) => {
      await open(page, '/settings/security')
      const card = cardOf(page, 'Sessions')
      const trigger = card.getByRole('button', { name: 'Sign out iPhone · Safari', exact: true })

      await trigger.click()
      const popover = page.getByRole('dialog', { name: 'Sign out iPhone · Safari?', exact: true })
      await expect(popover).toBeVisible()
      await popover.getByRole('button', { name: 'Cancel', exact: true }).click()

      await expect(popover).toBeHidden()
      await expect(trigger).toBeFocused()
      await expect(card.getByRole('listitem')).toHaveCount(3)
    })

    test('confirming Sign out removes the row and puts focus on the sessions', async ({ page }) => {
      await open(page, '/settings/security')
      const card = cardOf(page, 'Sessions')
      const sessions = card.getByRole('list', { name: 'Sessions' })
      await expect(sessions.getByRole('listitem')).toHaveCount(3)

      await card.getByRole('button', { name: 'Sign out iPhone · Safari', exact: true }).click()
      const popover = page.getByRole('dialog', { name: 'Sign out iPhone · Safari?', exact: true })
      await expect(popover).toBeVisible()
      await popover.getByRole('button', { name: 'Sign out', exact: true }).click()

      await expect(sessions.getByRole('listitem')).toHaveCount(2)
      await expect(card.getByRole('button', { name: 'iPhone · Safari', exact: true })).toHaveCount(
        0,
      )
      await expect(sessions).toBeFocused()
      await closeToast(page, 'Signed out iPhone · Safari')
    })

    test('the current device has no Sign out', async ({ page }) => {
      await open(page, '/settings/security')
      const rows = cardOf(page, 'Sessions').getByRole('listitem')
      const signOut = { name: /^Sign out / }

      const current = rows.filter({ hasText: 'This device' })
      await expect(current).toHaveCount(1)
      await expect(current).toContainText('MacBook Pro · Chrome')
      await expect(current.getByRole('button', signOut)).toHaveCount(0)
      await expect(
        rows.filter({ hasNotText: 'This device' }).getByRole('button', signOut),
      ).toHaveCount(2)
    })
  })

  test.describe('notifications', () => {
    test('a channel toggles with a toast', async ({ page }) => {
      await open(page, '/settings/notifications')
      const channels = page.getByRole('group', { name: 'Channels' })
      const sms = channels.getByRole('button', { name: 'SMS', exact: true })
      const slack = channels.getByRole('button', { name: 'Slack', exact: true })
      await expect(sms).toHaveAttribute('aria-pressed', 'false')
      await expect(slack).toHaveAttribute('aria-pressed', 'true')

      await sms.click()
      await expect(sms).toHaveAttribute('aria-pressed', 'true')
      await closeToast(page, 'SMS on')

      await slack.click()
      await expect(slack).toHaveAttribute('aria-pressed', 'false')
      await closeToast(page, 'Slack off')
    })

    test('choosing a time zone saves it with a toast', async ({ page }) => {
      await open(page, '/settings/notifications')
      const zone = page.getByRole('combobox', { name: 'Time zone' })
      await expect(zone).toHaveValue('Europe/London')

      await page.getByRole('button', { name: 'Show time zones' }).click()
      await page.getByRole('option', { name: 'Asia/Tokyo', exact: true }).click()

      await expect(zone).toHaveValue('Asia/Tokyo')
      await closeToast(page, 'Time zone set to Asia/Tokyo')
    })

    test('"Pause until" refuses a day before the demo\'s today and takes a later one', async ({
      page,
    }) => {
      await open(page, '/settings/notifications')
      const input = page.getByRole('textbox', { name: 'Pause until' })
      await expect(input).toHaveValue('12/12/2026')

      await page.getByRole('button', { name: 'Open calendar for Pause until' }).click()
      const calendar = page.getByRole('application', { name: 'calendar' })
      await expect(calendar).toBeVisible()
      await expect(calendar.getByRole('button', { name: 'Switch to month view' })).toHaveText(
        'December 2026',
      )

      // 4 December is before the demo's today (5 December): not on offer, and a click does nothing.
      const fourth = calendar.getByRole('button', { name: /December 4, 2026$/ })
      await expect(fourth).toHaveAttribute('aria-disabled', 'true')
      await expect(fourth).toHaveAttribute('data-disabled', '')
      await fourth.click({ force: true })
      await expect(input).toHaveValue('12/12/2026')
      await expect(toast(page, 'Paused until 4 Dec 2026')).toHaveCount(0)

      await calendar.getByRole('button', { name: /December 20, 2026$/ }).click()

      await expect(input).toHaveValue('12/20/2026')
      await closeToast(page, 'Paused until 20 Dec 2026')
    })

    test("a typed day before the demo's today becomes today, and is saved", async ({ page }) => {
      await open(page, '/settings/notifications')
      const input = page.getByRole('textbox', { name: 'Pause until' })
      await expect(input).toHaveValue('12/12/2026')

      await input.fill('12/01/2026')
      await input.press('Tab')

      await expect(input).toHaveValue('12/05/2026')
      await closeToast(page, 'Paused until 5 Dec 2026')
      await expect(toast(page, 'Not saved')).toHaveCount(0)
    })

    test('a switch saves with a toast', async ({ page }) => {
      await open(page, '/settings/notifications')
      const group = page.getByRole('group', { name: 'Deployments' })
      const fails = group.getByRole('switch', { name: 'A rollout fails' })
      await expect(fails).toBeChecked()

      // The switch's input is visually hidden: click its label, as a pointer would.
      await group.getByText('A rollout fails', { exact: true }).click()

      await expect(fails).not.toBeChecked()
      await closeToast(page, 'A rollout fails off')
    })

    test('the accordion opens one group at a time, the first on load', async ({ page }) => {
      await open(page, '/settings/notifications')
      const deployments = page.getByRole('button', { name: 'Deployments', exact: true })
      const incidents = page.getByRole('button', { name: 'Incidents', exact: true })
      await expect(deployments).toHaveAttribute('aria-expanded', 'true')
      await expect(incidents).toHaveAttribute('aria-expanded', 'false')

      await incidents.click()

      await expect(incidents).toHaveAttribute('aria-expanded', 'true')
      await expect(deployments).toHaveAttribute('aria-expanded', 'false')
      await expect(page.getByRole('switch', { name: 'Weekly digest' })).toBeVisible()
      await expect(page.getByRole('switch', { name: 'A rollout fails' })).toBeHidden()
    })
  })

  test.describe('data', () => {
    test("the presets fill the range from the demo's today", async ({ page }) => {
      await open(page, '/settings/data')
      const card = cardOf(page, 'Export')
      const start = card.getByRole('textbox', { name: 'Date range start' })
      const end = card.getByRole('textbox', { name: 'Date range end' })

      await card.getByRole('button', { name: 'Last 7 days', exact: true }).click()
      await expect(start).toHaveValue('11/29/2026')
      await expect(end).toHaveValue('12/05/2026')

      await card.getByRole('button', { name: 'Last 30 days', exact: true }).click()
      await expect(start).toHaveValue('11/06/2026')
      await expect(end).toHaveValue('12/05/2026')
    })

    test('Export shows a loading toast that becomes "Export ready"', async ({ page }) => {
      await open(page, '/settings/data')
      const exportButton = cardOf(page, 'Export').getByRole('button', {
        name: 'Export',
        exact: true,
      })

      await exportButton.click()

      await expect(toast(page, 'Preparing export…')).toBeVisible()
      await expect(exportButton).toHaveAttribute('aria-disabled', 'true')
      await expect(toast(page, 'Export ready')).toBeVisible()
      await expect(toast(page, 'Preparing export…')).toHaveCount(0)
      await expect(exportButton).not.toHaveAttribute('aria-disabled')
      await closeToast(page, 'Export ready')
    })

    test('clearing one end of the range turns Export off', async ({ page }) => {
      await open(page, '/settings/data')
      const card = cardOf(page, 'Export')
      const exportButton = card.getByRole('button', { name: 'Export', exact: true })
      const end = card.getByRole('textbox', { name: 'Date range end' })
      await expect(exportButton).not.toHaveAttribute('aria-disabled')

      await end.fill('')
      await end.press('Tab')

      await expect(exportButton).toHaveAttribute('aria-disabled', 'true')
      await expect(card.getByText('Pick the first and the last day to export.')).toBeVisible()
    })

    test('"Advanced options" opens and closes', async ({ page }) => {
      await open(page, '/settings/data')
      const card = cardOf(page, 'Export')
      const trigger = card.getByRole('button', { name: 'Advanced options' })
      const delimiter = card.getByRole('radiogroup', { name: 'Delimiter' })
      await expect(trigger).toHaveAttribute('aria-expanded', 'false')
      await expect(delimiter).toBeHidden()

      await trigger.click()
      await expect(trigger).toHaveAttribute('aria-expanded', 'true')
      await expect(delimiter).toBeVisible()

      await trigger.click()
      await expect(trigger).toHaveAttribute('aria-expanded', 'false')
      await expect(delimiter).toBeHidden()
    })

    test('Send waits for a star, then thanks you', async ({ page }) => {
      await open(page, '/settings/data')
      const card = cardOf(page, 'Feedback')
      const send = card.getByRole('button', { name: 'Send', exact: true })
      await expect(send).toHaveAttribute('aria-disabled', 'true')

      await card.getByRole('radio', { name: '4 stars' }).click()
      await expect(card.getByRole('radio', { name: '4 stars' })).toHaveAttribute(
        'aria-checked',
        'true',
      )
      await expect(send).not.toHaveAttribute('aria-disabled')
      await send.click()

      await closeToast(page, 'Thanks for the feedback')
    })

    test('Delete workspace: Cancel closes the dialog with focus back on the button', async ({
      page,
    }) => {
      await open(page, '/settings/data')
      const trigger = page.getByRole('button', { name: 'Delete workspace…', exact: true })

      await trigger.click()
      const dialog = page.getByRole('alertdialog', { name: 'Delete this workspace?' })
      await expect(dialog).toBeVisible()
      await dialog.getByRole('button', { name: 'Cancel', exact: true }).click()

      await expect(dialog).toHaveCount(0)
      await expect(trigger).toBeFocused()
      await expect(toast(page, 'Nothing was deleted. This is a demo.')).toHaveCount(0)
    })

    test('Delete workspace: confirming shows the demo toast with focus back on the button', async ({
      page,
    }) => {
      await open(page, '/settings/data')
      const trigger = page.getByRole('button', { name: 'Delete workspace…', exact: true })

      await trigger.click()
      const dialog = page.getByRole('alertdialog', { name: 'Delete this workspace?' })
      await expect(dialog).toBeVisible()
      await dialog.getByRole('button', { name: 'Delete workspace', exact: true }).click()

      await expect(dialog).toHaveCount(0)
      await expect(trigger).toBeFocused()
      await closeToast(page, 'Nothing was deleted. This is a demo.')
    })
  })

  test.describe('preview panel', () => {
    test('opens from its floating trigger after a toast and follows a link', async ({ page }) => {
      await open(page, '/settings/notifications')
      await page
        .getByRole('group', { name: 'Channels' })
        .getByRole('button', { name: 'SMS', exact: true })
        .click()
      await closeToast(page, 'SMS on')

      await page.getByTestId('preview-panel-trigger').click()
      const panel = page.getByRole('dialog', { name: 'Preview', exact: true })
      await expect(panel).toBeVisible()
      await panel.getByRole('link', { name: 'Buttons', exact: true }).click()

      await expect(page).toHaveURL(/\/components\/buttons$/)
      await expect(page.getByRole('heading', { level: 1, name: 'Components' })).toBeVisible()
    })
  })
})
