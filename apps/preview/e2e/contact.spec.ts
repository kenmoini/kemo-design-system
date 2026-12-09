import { expect, type Locator, type Page, test } from '@playwright/test'
import { guardErrors, hydrated, open, settledBorderColor } from './helpers'

const errors = guardErrors(test)

/** The mock handler's sentence for a name or message containing "fail". */
const FAILED =
  'We could not send your message. Nothing was lost: try again, or write to sales@kemo.example.'
/** How long the mock handler waits before it answers (`contactDelayMs` in `src/lib/mock-contact`). */
const SEND_DELAY_MS = 600

const REPLY = {
  Sales: 'Sales replies within one working day.',
  Support: 'Support replies within four working hours.',
  Security: 'Security replies within four hours.',
} as const
/** The start of the Security topic's note (the rest holds a link). */
const SECURITY_NOTE = /^Please do not put the details of a vulnerability in this form\./

/** The top bar. */
const bar = (page: Page) => page.locator('header[data-header]')
const form = (page: Page) => page.getByRole('main').locator('form')
const field = (page: Page, name: string) => form(page).getByRole('textbox', { name, exact: true })
const nameField = (page: Page) => field(page, 'Name')
const emailField = (page: Page) => field(page, 'Work email')
const companyField = (page: Page) => field(page, 'Company (optional)')
const messageField = (page: Page) => field(page, 'Message')
/** The submit button, by its type: its name changes to "Sending" while a send runs. */
const send = (page: Page) => form(page).locator('button[type="submit"]')
/** The heading of the confirmation that replaces the form. */
const sentHeading = (page: Page) =>
  page.getByRole('main').getByRole('heading', { level: 2, name: 'Message sent' })
/**
 * The confirmation: the heading's container, which also holds the status region (the three
 * sentences), the summary and "Send another message".
 */
const confirmation = (page: Page) => sentHeading(page).locator('xpath=..')
/** The Security note where it is shown, not its copy in the cards' visually hidden live region. */
const securityNote = (page: Page) =>
  form(page).getByText(SECURITY_NOTE).and(page.locator(':not([aria-live])'))

const VARIANTS = [
  {
    id: 'side-by-side',
    h1: 'Talk to the people who build Kemo',
    /** The card around the form. */
    card: (page: Page) => form(page).locator('xpath=..'),
  },
  {
    id: 'self-service',
    h1: 'The quickest way to an answer',
    /** The first shortcut card. */
    card: (page: Page) =>
      page.getByRole('main').getByRole('listitem').filter({ hasText: 'Ask the community' }),
  },
] as const

type VariantId = (typeof VARIANTS)[number]['id']

/** The topic control: the radio group in side-by-side, the select in self-service. */
const topicControl = (page: Page, variant: VariantId) =>
  variant === 'side-by-side'
    ? form(page).getByRole('radiogroup', { name: 'What is it about?' })
    : form(page).getByRole('combobox', { name: 'Topic' })

async function chooseTopic(page: Page, variant: VariantId, label: string) {
  if (variant === 'side-by-side') {
    // The card is the radio's label; the radio itself is visually hidden inside it.
    const radio = page.getByRole('radio', { name: label, exact: true })
    await form(page).locator('label').filter({ has: radio }).click()
    return
  }
  const select = topicControl(page, variant)
  await select.click()
  await page.getByRole('option', { name: label, exact: true }).click()
  // The select hands focus back to its trigger a frame after an option is chosen.
  await expect(select).toBeFocused()
}

async function expectTopic(page: Page, variant: VariantId, label: keyof typeof REPLY) {
  if (variant === 'side-by-side') {
    await expect(form(page).getByRole('radio', { name: label, exact: true })).toBeChecked()
  } else {
    await expect(topicControl(page, variant)).toHaveText(label)
  }
  // The line beside Send, which describes the button.
  await expect(form(page).getByText(REPLY[label], { exact: true })).toBeVisible()
  await expect(send(page)).toHaveAccessibleDescription(REPLY[label])
}

const VALUES = {
  name: 'Priya Raman',
  email: 'priya@northwind.example',
  company: 'Northwind',
  message: 'We run 40 services on Kubernetes and would like a demo.',
}

async function fillForm(page: Page, values: typeof VALUES) {
  await nameField(page).fill(values.name)
  await emailField(page).fill(values.email)
  await companyField(page).fill(values.company)
  await messageField(page).fill(values.message)
}

async function expectValues(page: Page, values: typeof VALUES) {
  await expect(nameField(page)).toHaveValue(values.name)
  await expect(emailField(page)).toHaveValue(values.email)
  await expect(companyField(page)).toHaveValue(values.company)
  await expect(messageField(page)).toHaveValue(values.message)
}

/**
 * Scrolls until Send sits just under the bar (as far as the page goes): a visitor who has scrolled
 * down to the button, with the top of the form above the screen or under the bar.
 */
const scrollSendUnderBar = (page: Page) =>
  page.evaluate(() => {
    const barBottom = document.querySelector('header[data-header]')!.getBoundingClientRect().bottom
    const button = document.querySelector('main form button[type="submit"]')!
    window.scrollTo(0, window.scrollY + button.getBoundingClientRect().top - barBottom - 16)
  })

/** Scrolls until the element's top edge is `offset` px below the viewport's top. */
const scrollToTop = (page: Page, target: Locator, offset: number) =>
  target.evaluate(
    (el, gap) => window.scrollTo(0, window.scrollY + el.getBoundingClientRect().top - gap),
    offset,
  )

/** The bar's lower edge and the element's top and bottom edges, in viewport pixels. */
const edges = (page: Page, target: Locator) =>
  Promise.all([
    bar(page).evaluate((el) => el.getBoundingClientRect().bottom),
    target.evaluate((el) => {
      const box = el.getBoundingClientRect()
      return { top: box.top, bottom: box.bottom, viewport: window.innerHeight }
    }),
  ])

/** Fails unless the element's top is above the bar's lower edge: hidden, before the step. */
async function expectUnderOrAboveBar(page: Page, target: Locator) {
  const [barBottom, box] = await edges(page, target)
  expect(box.top, 'the element starts hidden under the bar or above the screen').toBeLessThan(
    barBottom,
  )
}

/**
 * Fails unless the element's bottom is at or above the bar's lower edge: wholly hidden, before the
 * step. (A field partly in sight below the bar is one the browser may leave where it is.)
 */
async function expectWhollyUnderOrAboveBar(page: Page, target: Locator) {
  const [barBottom, box] = await edges(page, target)
  expect(
    box.bottom,
    'the element starts wholly hidden under the bar or above the screen',
  ).toBeLessThanOrEqual(barBottom)
}

/** Waits until the element lies wholly in the viewport, its top at or below the bar's lower edge. */
const expectWhollyBelowBar = (page: Page, target: Locator) =>
  expect
    .poll(async () => {
      const [barBottom, box] = await edges(page, target)
      return box.top >= barBottom && box.bottom <= box.viewport
    })
    .toBe(true)

/** An element's box in viewport pixels. */
const rect = (target: Locator) =>
  target.evaluate((el) => {
    const { top, bottom, left } = el.getBoundingClientRect()
    return { top, bottom, left }
  })

/** True when a colour is fully transparent (a zero alpha; `rgb(0, 0, 0)` is black, not clear). */
const isTransparent = (color: string) => color === 'transparent' || /^rgba\(.*,\s*0\)$/.test(color)

test.use({ viewport: { width: 1440, height: 900 } })

test.describe('Contact page', () => {
  test('/contact lands on the side-by-side layout', async ({ page }) => {
    await open(page, '/contact')
    await expect(page).toHaveURL(/\/contact\/side-by-side$/)
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(VARIANTS[0].h1)
  })

  test('an unknown layout is a 404', async ({ page }) => {
    // The browser logs the failed document load of the 404 itself.
    errors.expect('status of 404')
    const response = await page.goto('/contact/nope')
    expect(response?.status()).toBe(404)
    await expect(
      page.getByRole('heading', { level: 1, name: "There's nothing at this address." }),
    ).toBeVisible()
  })

  test('side-by-side: the four channel links go where they say', async ({ page }) => {
    await open(page, '/contact/side-by-side')
    const channels = page
      .getByRole('main')
      .getByRole('list')
      .filter({ hasText: 'Plans, pricing, procurement' })
    const links = channels.getByRole('link')
    await expect(links).toHaveText([
      'sales@kemo.example',
      'support@kemo.example',
      'security@kemo.example',
      'Open the forum',
    ])
    expect(await links.evaluateAll((all) => all.map((a) => a.getAttribute('href')))).toEqual([
      'mailto:sales@kemo.example',
      'mailto:support@kemo.example',
      'mailto:security@kemo.example',
      '/forum',
    ])
  })

  test('self-service: the three shortcut links go where they say', async ({ page }) => {
    await open(page, '/contact/self-service')
    const shortcuts = page
      .getByRole('main')
      .getByRole('list')
      .filter({ hasText: 'Ask the community' })
    await expect(shortcuts.getByRole('listitem')).toHaveCount(3)
    const links = shortcuts.getByRole('link')
    await expect(links).toHaveText([
      'Open the forum',
      'Browse the answers',
      'security@kemo.example',
    ])
    expect(await links.evaluateAll((all) => all.map((a) => a.getAttribute('href')))).toEqual([
      '/forum',
      '/faq',
      'mailto:security@kemo.example',
    ])
  })

  test('self-service: the first question is open and opening another closes it', async ({
    page,
  }) => {
    await open(page, '/contact/self-service')
    const main = page.getByRole('main')
    const first = main.getByRole('button', { name: 'Do you offer a trial?' })
    const second = main.getByRole('button', { name: 'Can I talk to an engineer?' })
    const firstAnswer = main.getByText(
      'Yes: every plan starts with 30 days free, no card needed.',
      { exact: true },
    )
    const secondAnswer = main.getByText(
      'Yes. Choose Sales and say what you run today; a platform engineer joins the first call.',
      { exact: true },
    )
    await expect(first).toHaveAttribute('aria-expanded', 'true')
    await expect(firstAnswer).toBeVisible()
    await expect(second).toHaveAttribute('aria-expanded', 'false')
    await expect(secondAnswer).toBeHidden()

    await second.click()
    await expect(second).toHaveAttribute('aria-expanded', 'true')
    await expect(secondAnswer).toBeVisible()
    await expect(first).toHaveAttribute('aria-expanded', 'false')
    await expect(firstAnswer).toBeHidden()

    // The open question closes too.
    await second.click()
    await expect(second).toHaveAttribute('aria-expanded', 'false')
    await expect(secondAnswer).toBeHidden()
  })

  test('side-by-side: beside a taller form card the start column stays a compact stack', async ({
    page,
  }) => {
    await open(page, '/contact/side-by-side')
    // The tallest the card gets: the Security note, the failure alert (it stays through a Send that
    // fails validation), the count and two errors. It is then taller than the start column.
    await chooseTopic(page, 'side-by-side', 'Security')
    await fillForm(page, { ...VALUES, name: 'Priya fail', message: 'x'.repeat(1900) })
    await send(page).click()
    await expect(form(page).getByRole('group', { name: FAILED, exact: true })).toBeVisible()
    await nameField(page).fill('')
    await messageField(page).fill('x'.repeat(2001))
    await send(page).click()
    await expect(form(page).getByText('Enter your name.', { exact: true })).toBeVisible()
    await expect(
      form(page).getByText('Keep the message under 2,000 characters.', { exact: true }),
    ).toBeVisible()

    const block = (title: string) =>
      page.getByRole('main').getByRole('heading', { level: 2, name: title }).locator('xpath=../..')
    const channels = await rect(block('Or reach us directly'))
    const hubs = await rect(block('Where we are'))
    const card = await rect(form(page).locator('xpath=..'))
    const gap = await block('Where we are').evaluate((el) =>
      parseFloat(getComputedStyle(el).marginTop),
    )
    expect(gap).toBeGreaterThan(0)
    // The hubs follow the channels by their margin alone: the card's extra height went to the
    // last row, not into gaps between the start column's blocks...
    expect(hubs.top).toBeCloseTo(channels.bottom + gap, 0)
    // ...so the stack ends well above the card's foot.
    expect(card.bottom - hubs.bottom).toBeGreaterThan(40)
  })

  test('self-service: each shortcut link starts under its title, and the three links share a foot', async ({
    page,
  }) => {
    await open(page, '/contact/self-service')
    const cards = page
      .getByRole('main')
      .getByRole('list')
      .filter({ hasText: 'Ask the community' })
      .getByRole('listitem')
    await expect(cards).toHaveCount(3)
    const edges = await cards.evaluateAll((items) =>
      items.map((item) => {
        const title = item.querySelector('b')!.getBoundingClientRect()
        const link = item.querySelector('a')!.getBoundingClientRect()
        return { titleLeft: title.left, linkLeft: link.left, linkBottom: link.bottom }
      }),
    )
    for (const card of edges) expect(card.linkLeft).toBeCloseTo(card.titleLeft, 0)
    for (const card of edges) expect(card.linkBottom).toBeCloseTo(edges[0]!.linkBottom, 0)
  })

  for (const variant of VARIANTS) {
    const route = `/contact/${variant.id}`

    test.describe(variant.id, () => {
      test('answers 200 with one h1 and no console error', async ({ page }) => {
        const response = await page.goto(route)
        expect(response?.status()).toBe(200)
        await hydrated(page)
        await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1)
        await expect(page.getByRole('heading', { level: 1 })).toHaveText(variant.h1)
      })

      for (const width of [375, 768]) {
        test(`does not scroll sideways at ${width} px`, async ({ page }) => {
          await page.setViewportSize({ width, height: 800 })
          await open(page, route)
          const overflow = await page.evaluate(
            () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
          )
          expect(overflow).toBeLessThanOrEqual(0)
        })
      }

      test('the Site nav marks Contact as the page you are on', async ({ page }) => {
        await open(page, route)
        const nav = page.getByRole('navigation', { name: 'Site' })
        await expect(nav.getByRole('link', { name: 'Contact', exact: true })).toHaveAttribute(
          'aria-current',
          'page',
        )
        await expect(nav.locator('[aria-current="page"]')).toHaveCount(1)
      })

      test('an empty Send names each missing field and focuses Name below the bar', async ({
        page,
      }) => {
        // A phone, scrolled until Name is hidden under the bar with Send in sight. (A field wholly
        // above the screen is centred by Chrome whatever the page does; one under the bar is not.)
        await page.setViewportSize({ width: 375, height: 800 })
        await open(page, route)
        await scrollToTop(page, nameField(page), 8)
        await expect(nameField(page)).toBeInViewport()
        await expectWhollyUnderOrAboveBar(page, nameField(page))
        await expect(send(page)).toBeInViewport({ ratio: 1 })
        // Nothing is validated before Send.
        await expect(form(page).getByText('Enter your name.')).toHaveCount(0)

        await send(page).click()

        await expect(nameField(page)).toBeFocused()
        await expect(nameField(page)).toHaveAccessibleDescription('Enter your name.')
        await expect(emailField(page)).toHaveAccessibleDescription('Enter a valid email address.')
        await expect(messageField(page)).toHaveAccessibleDescription('Write a message.')
        for (const message of [
          'Enter your name.',
          'Enter a valid email address.',
          'Write a message.',
        ]) {
          await expect(form(page).getByText(message, { exact: true })).toBeVisible()
        }
        await expect(nameField(page)).toBeInViewport()
        await expectWhollyBelowBar(page, nameField(page))
      })

      test('fixing a field clears its error and leaves the others', async ({ page }) => {
        await open(page, route)
        await send(page).click()
        const nameError = form(page).getByText('Enter your name.', { exact: true })
        const emailError = form(page).getByText('Enter a valid email address.', { exact: true })
        const messageError = form(page).getByText('Write a message.', { exact: true })
        await expect(nameError).toBeVisible()

        await nameField(page).fill(VALUES.name)
        await expect(nameError).toHaveCount(0)
        await expect(nameField(page)).not.toHaveAttribute('aria-invalid', 'true')
        await expect(emailError).toBeVisible()
        await expect(messageError).toBeVisible()

        await emailField(page).fill('priya@northwind')
        await expect(emailError).toBeVisible()
        await emailField(page).fill(VALUES.email)
        await expect(emailError).toHaveCount(0)
        await expect(messageError).toBeVisible()

        await messageField(page).fill(VALUES.message)
        await expect(messageError).toHaveCount(0)
        await expect(form(page).locator('[aria-invalid="true"]')).toHaveCount(0)
      })

      test('no red before Send: an emptied Name and an unfinished Work email keep an untouched field’s border', async ({
        page,
      }) => {
        await open(page, route)
        // A required field nobody has touched yet.
        const untouched = await settledBorderColor(emailField(page))

        await nameField(page).pressSequentially('Priya')
        await nameField(page).press('ControlOrMeta+a')
        await nameField(page).press('Backspace')
        await expect(nameField(page)).toHaveValue('')
        await nameField(page).press('Tab')
        await expect(nameField(page)).not.toBeFocused()
        expect(await settledBorderColor(nameField(page))).toBe(untouched)

        await emailField(page).pressSequentially('priya')
        await emailField(page).press('Tab')
        await expect(emailField(page)).not.toBeFocused()
        expect(await settledBorderColor(emailField(page))).toBe(untouched)
        // Nothing is validated before Send.
        await expect(form(page).getByText('Enter your name.')).toHaveCount(0)
        await expect(form(page).getByText('Enter a valid email address.')).toHaveCount(0)
      })

      for (const [width, height] of [
        [1440, 800],
        [375, 800],
      ] as const) {
        test(`a failed send keeps everything typed and shows the alert in view at ${width} px`, async ({
          page,
        }) => {
          await page.setViewportSize({ width, height })
          await open(page, route)
          const values = { ...VALUES, message: 'Please let this send fail.' }
          await fillForm(page, values)
          await scrollSendUnderBar(page)
          // The alert's place, the top of the form, is out of sight when Send is pressed.
          await expectUnderOrAboveBar(page, form(page))

          // The page's clock stands still, so the sending state is seen however slow the runner is.
          const now = Date.now()
          await page.clock.install({ time: now })
          await page.clock.pauseAt(now + 1000)
          await send(page).click()
          await expect(send(page)).toHaveText('Sending')
          await expect(send(page)).toBeDisabled()
          await expectValues(page, values)
          await page.clock.runFor(SEND_DELAY_MS)
          await page.clock.resume()

          const alert = form(page).getByRole('group', { name: FAILED, exact: true })
          await expect(alert).toBeVisible()
          await expect(alert).toBeFocused()
          await expect(alert).toBeInViewport({ ratio: 1 })
          await expectWhollyBelowBar(page, alert)
          await expectValues(page, values)
          await expect(send(page)).toHaveText('Send message')
          await expect(send(page)).toBeEnabled()
          await expect(confirmation(page)).toHaveCount(0)
        })
      }

      test('a good send confirms, and "Send another message" starts again on the same topic', async ({
        page,
      }) => {
        await open(page, route)
        await chooseTopic(page, variant.id, 'Support')
        await fillForm(page, VALUES)
        await send(page).click()

        await expect(sentHeading(page)).toBeFocused()
        const sent = confirmation(page)
        // The status region is the three sentences; the heading is announced by focus.
        const status = sent.getByRole('status')
        await expect(status.locator(':scope > *')).toHaveText([
          'Thanks, Priya.',
          REPLY.Support,
          'We will write to priya@northwind.example.',
        ])
        await expect(status).toBeVisible()
        await expect(status.getByRole('heading')).toHaveCount(0)
        await expect(form(page)).toHaveCount(0)

        await sent.getByRole('button', { name: 'Send another message' }).click()
        await expect(nameField(page)).toBeFocused()
        await expectValues(page, { name: '', email: '', company: '', message: '' })
        await expectTopic(page, variant.id, 'Support')
        await expect(confirmation(page)).toHaveCount(0)
        await expect(form(page).locator('[aria-invalid="true"]')).toHaveCount(0)
      })

      test('a good send at 375 px focuses the confirmation heading below the bar', async ({
        page,
      }) => {
        // A phone tall enough to show Send with the form's top 50 px above the screen.
        await page.setViewportSize({ width: 375, height: 844 })
        await open(page, route)
        await fillForm(page, VALUES)
        // The form's top 50 px above the screen, Send in sight: the confirmation's heading, drawn
        // near the form's top in its place, appears wholly under the bar. (A heading that appears
        // above the screen is centred by Chrome whatever the page does.)
        await scrollToTop(page, form(page), -50)
        await expect(send(page)).toBeInViewport({ ratio: 1 })
        const scrolled = await page.evaluate(() => window.scrollY)

        await send(page).click()

        await expect(sentHeading(page)).toBeFocused()
        // Where the heading appeared, before its focus moved the page: wholly under the bar. The
        // shorter page still reaches the scroll Send was pressed at, so nothing else moved it.
        const appeared = await sentHeading(page).evaluate((el, before) => {
          const box = el.getBoundingClientRect()
          const shift = window.scrollY - before
          const reach = document.documentElement.scrollHeight - window.innerHeight
          return { top: box.top + shift, bottom: box.bottom + shift, reach, before }
        }, scrolled)
        expect(appeared.reach).toBeGreaterThanOrEqual(appeared.before)
        expect(appeared.top).toBeGreaterThanOrEqual(0)
        expect(appeared.bottom).toBeLessThanOrEqual(
          await bar(page).evaluate((el) => el.getBoundingClientRect().bottom),
        )
        await expect(sentHeading(page)).toBeInViewport()
        await expectWhollyBelowBar(page, sentHeading(page))
      })

      test('a double click on Send sends once', async ({ page }) => {
        // Counts the mock handler's sends: each one waits on a single timer of its delay.
        await page.addInitScript((delay) => {
          const counted = window as unknown as { sends: number }
          counted.sends = 0
          const original = window.setTimeout
          window.setTimeout = ((handler: TimerHandler, timeout?: number, ...rest: unknown[]) => {
            if (timeout === delay) counted.sends += 1
            return original(handler, timeout, ...rest)
          }) as typeof window.setTimeout
        }, SEND_DELAY_MS)
        await open(page, route)
        await fillForm(page, VALUES)
        const sends = () => page.evaluate(() => (window as unknown as { sends: number }).sends)
        const before = await sends()

        await send(page).dblclick()

        await expect(sentHeading(page)).toBeFocused()
        await expect(confirmation(page)).toHaveCount(1)
        expect(await sends()).toBe(before + 1)
      })

      test('the topic changes the line beside Send and shows its note', async ({ page }) => {
        await open(page, route)
        await expectTopic(page, variant.id, 'Sales')
        await expect(securityNote(page)).toHaveCount(0)

        await chooseTopic(page, variant.id, 'Security')
        await expectTopic(page, variant.id, 'Security')
        await expect(form(page).getByText(REPLY.Sales, { exact: true })).toHaveCount(0)
        await expect(securityNote(page)).toBeVisible()
        await expect(topicControl(page, variant.id)).toHaveAccessibleDescription(SECURITY_NOTE)
      })

      test('?topic=security opens with Security chosen', async ({ page }) => {
        await open(page, `${route}?topic=security`)
        await expectTopic(page, variant.id, 'Security')
        await expect(securityNote(page)).toBeVisible()
      })

      test('?topic=nope is ignored and Sales stays chosen', async ({ page }) => {
        await open(page, `${route}?topic=nope`)
        await expectTopic(page, variant.id, 'Sales')
        await expect(securityNote(page)).toHaveCount(0)
      })

      test('the count shows from 1,800 characters and Send refuses 2,001', async ({ page }) => {
        await open(page, route)
        await nameField(page).fill(VALUES.name)
        await emailField(page).fill(VALUES.email)
        const count = form(page).getByText(/^[\d,]+ of 2,000$/)

        await messageField(page).fill('x'.repeat(1799))
        await expect(count).toHaveCount(0)
        await messageField(page).fill('x'.repeat(1800))
        await expect(count).toHaveText('1,800 of 2,000')
        const long = 'x'.repeat(2001)
        await messageField(page).fill(long)
        await expect(count).toHaveText('2,001 of 2,000')

        await send(page).click()
        const limit = 'Keep the message under 2,000 characters.'
        await expect(form(page).getByText(limit, { exact: true })).toBeVisible()
        await expect(messageField(page)).toBeFocused()
        await expect(messageField(page)).toHaveAccessibleDescription(new RegExp(`^${limit}`))
        await expect(messageField(page)).toHaveValue(long)
        await expect(send(page)).toHaveText('Send message')
        await expect(confirmation(page)).toHaveCount(0)
      })

      test('the bar stays pinned at the top after scrolling', async ({ page }) => {
        await open(page, route)
        await expect(bar(page)).toHaveAttribute('data-header', 'sticky')
        await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight))
        // Well past the bar's own height, so a bar in the flow would have left the screen.
        await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(200)
        await expect(bar(page)).toHaveAttribute('data-scrolled', '')
        await expect.poll(() => bar(page).evaluate((el) => el.getBoundingClientRect().top)).toBe(0)
        await expect(bar(page)).toBeInViewport({ ratio: 1 })
      })

      test('a card differs between the light and the dark theme', async ({ page }) => {
        const backgrounds: string[] = []
        for (const scheme of ['light', 'dark'] as const) {
          await page.emulateMedia({ colorScheme: scheme })
          await open(page, route)
          backgrounds.push(
            await variant.card(page).evaluate((el) => getComputedStyle(el).backgroundColor),
          )
        }
        expect(isTransparent(backgrounds[0]!)).toBe(false)
        expect(isTransparent(backgrounds[1]!)).toBe(false)
        expect(backgrounds[1]).not.toBe(backgrounds[0])
      })
    })
  }
})
