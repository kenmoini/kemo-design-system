import { expect, type Locator, type Page, test } from '@playwright/test'
import { guardErrors, hydrated, open, settledBorderColor } from './helpers'

const errors = guardErrors(test)

const OPENINGS = '/careers'
const ROLE = '/careers/senior-platform-engineer'
const ROLE_TITLE = 'Senior Platform Engineer'
const OPENINGS_H1 = 'Help teams ship without holding their breath'

/** The eight mock roles, in the order the page lists them. */
const ROLES = [
  { slug: 'senior-platform-engineer', title: 'Senior Platform Engineer' },
  { slug: 'staff-engineer-deploy-pipeline', title: 'Staff Engineer, Deploy Pipeline' },
  { slug: 'site-reliability-engineer', title: 'Site Reliability Engineer' },
  { slug: 'product-designer', title: 'Product Designer' },
  { slug: 'developer-advocate', title: 'Developer Advocate' },
  { slug: 'support-engineer', title: 'Support Engineer' },
  { slug: 'technical-writer', title: 'Technical Writer' },
  { slug: 'people-operations-lead', title: 'People Operations Lead' },
]

/** The mock handler's sentence for a name containing "fail". */
const FAILED =
  'We could not send your application. Nothing was lost: try again, or write to careers@kemo.example.'
/** How long the mock handler waits before it answers (`careersDelayMs` in `src/lib/mock-careers`). */
const SEND_DELAY_MS = 600
/** The CV's size limit (`CAREERS_CV_MAX_BYTES`). */
const CV_MAX_BYTES = 5 * 1024 * 1024
/** The sentence under the CV when a drop or a pick brought no usable file. */
const refused = (name: string) => `${name} was not added: use one PDF or Word file up to 5 MB.`
const REPLY = 'We reply to every application within five working days.'

/** A file as the page receives it from a pick or a drop: a name, a media type and its bytes. */
interface Payload {
  name: string
  mimeType: string
  buffer: Buffer
}
const pdf = (name: string, size = 184_000): Payload => ({
  name,
  mimeType: 'application/pdf',
  buffer: Buffer.alloc(size, 0x25),
})
const CV = pdf('priya-raman-cv.pdf')

const VALUES = {
  name: 'Priya Raman',
  email: 'priya@northwind.example',
  location: 'Lisbon, Portugal',
  link: 'github.com/priya',
  note: 'I have run the scheduler at Northwind for three years.',
}

// ---------------------------------------------------------------------------------------------
// Shared locators and geometry.

/** The top bar. */
const bar = (page: Page) => page.locator('header[data-header]')
const main = (page: Page) => page.getByRole('main')
const siteNav = (page: Page) => page.getByRole('navigation', { name: 'Site' })

/** True when a colour is fully transparent (a zero alpha; `rgb(0, 0, 0)` is black, not clear). */
const isTransparent = (color: string) => color === 'transparent' || /^rgba\(.*,\s*0\)$/.test(color)

/** The bar's computed background colour. */
const barBackground = (page: Page) =>
  bar(page).evaluate((el) => getComputedStyle(el).backgroundColor)

/** An element's box in viewport pixels. */
const rect = (target: Locator) =>
  target.evaluate((el) => {
    const { top, bottom, left, right, width, height } = el.getBoundingClientRect()
    return { top, bottom, left, right, width, height }
  })

/** Scrolls until the element's top edge is `offset` px below the viewport's top. */
const scrollToTop = (target: Locator, offset = 0) =>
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

/** Waits until the element's top is at or below the bar's lower edge. */
const expectBelowBar = (page: Page, target: Locator) =>
  expect
    .poll(async () => {
      const [barBottom, box] = await edges(page, target)
      return box.top >= barBottom
    })
    .toBe(true)

/** Waits until the element lies wholly in the viewport, its top at or below the bar's lower edge. */
const expectWhollyBelowBar = (page: Page, target: Locator) =>
  expect
    .poll(async () => {
      const [barBottom, box] = await edges(page, target)
      return box.top >= barBottom && box.bottom <= box.viewport
    })
    .toBe(true)

const sideways = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)

// ---------------------------------------------------------------------------------------------
// The openings page.

const rolesSection = (page: Page) => main(page).getByRole('region', { name: 'Open roles' })
const search = (page: Page) => main(page).getByRole('searchbox', { name: 'Search roles' })
const teamSelect = (page: Page) => main(page).getByRole('combobox', { name: 'Team', exact: true })
const locationSelect = (page: Page) =>
  main(page).getByRole('combobox', { name: 'Location', exact: true })
const COUNT = /^(\d+ open roles?|\d+ of \d+ roles?)$/
/** The count as drawn above the search box, not its copy in the hidden status line. */
const count = (page: Page) =>
  rolesSection(page).getByText(COUNT).and(page.locator(':not([role="status"])'))
/** The selects' own labels, drawn above them. */
const teamLabel = (page: Page) => rolesSection(page).getByText('Team', { exact: true })
const locationLabel = (page: Page) => rolesSection(page).getByText('Location', { exact: true })
/** The count's hidden live copy. */
const countStatus = (page: Page) => rolesSection(page).getByRole('status')
/** The role rows' links, each named by its role's title. */
const roleLinks = (page: Page) => rolesSection(page).getByRole('listitem').getByRole('link')
const teamHeadings = (page: Page) => rolesSection(page).getByRole('heading', { level: 3 })
const clearFilters = (page: Page) =>
  rolesSection(page).getByRole('button', { name: 'Clear filters', exact: true })
/** The dashed box that replaces the groups when nothing matches. */
const emptyBox = (page: Page) =>
  rolesSection(page).getByText('No open roles match', { exact: true }).locator('xpath=..')

/**
 * Opens the openings page and waits until its list is React's own. The route is prerendered
 * without the query, so the first paint is a fallback that React replaces with the list read
 * from the address once the page has hydrated: a key typed into the fallback would go with it.
 * Then the count, which settles once the address is applied.
 */
async function openList(page: Page, path = OPENINGS) {
  await open(page, path)
  await expect
    .poll(() =>
      search(page).evaluate((el) => Object.keys(el).some((key) => key.startsWith('__react'))),
    )
    .toBe(true)
  await expect(count(page)).toBeVisible()
}

/** Chooses an option of a select; the select hands focus back to its trigger a frame later. */
async function choose(page: Page, select: Locator, option: string) {
  await select.click()
  await page.getByRole('option', { name: option, exact: true }).click()
  await expect(select).toBeFocused()
}

/** The count, drawn and announced. */
async function expectCount(page: Page, sentence: string) {
  await expect(count(page)).toHaveText(sentence)
  await expect(countStatus(page)).toHaveText(sentence)
}

const historyLength = (page: Page) => page.evaluate(() => window.history.length)

/**
 * Waits until Next's router has the history entry an in-page link made. The root layout hands the
 * entry over on `hashchange` and Next writes its state onto it (marked `__NA`, in
 * `next/dist/client/components/app-router.js`) as React commits, a moment after the jump: a
 * person's Back comes later than that, a test's next step can come sooner.
 */
const routerHasEntry = (page: Page) =>
  expect
    .poll(() =>
      page.evaluate(() => (window.history.state as { __NA?: boolean } | null)?.__NA === true),
    )
    .toBe(true)

// ---------------------------------------------------------------------------------------------
// A role's page and its form.

const summary = (page: Page) => page.getByRole('complementary', { name: 'About this role' })
const applyButton = (page: Page) =>
  summary(page).getByRole('link', { name: 'Apply for this role', exact: true })
/** The apply card (the summary button's target). */
const applyCard = (page: Page) => page.locator('#apply')
const form = (page: Page) => applyCard(page).locator('form')
const field = (page: Page, name: string) => form(page).getByRole('textbox', { name, exact: true })
const nameField = (page: Page) => field(page, 'Full name')
const emailField = (page: Page) => field(page, 'Email')
const basedField = (page: Page) => field(page, 'Where are you based?')
const linkField = (page: Page) => field(page, 'Link (optional)')
const noteField = (page: Page) => field(page, 'Anything else? (optional)')
/** The CV's drop zone: a button named by the field's label. */
const zone = (page: Page) => form(page).getByRole('button', { name: 'CV', exact: true })
/** The one line under the CV: a refusal, or the form's "Attach your CV.". */
const cvLine = (page: Page) => form(page).getByRole('status')
/** A chosen file's row. */
const cvRow = (page: Page, name: string) =>
  form(page).getByRole('listitem').filter({ hasText: name })
const replace = (page: Page) => form(page).getByRole('button', { name: 'Replace', exact: true })
/** The submit button, by its type: its name changes to "Sending" while a send runs. */
const send = (page: Page) => form(page).locator('button[type="submit"]')
const sentHeading = (page: Page) =>
  applyCard(page).getByRole('heading', { level: 2, name: 'Application sent' })
/** The confirmation: the heading's container, with the status sentences, summary and link. */
const confirmation = (page: Page) => sentHeading(page).locator('xpath=..')

async function fillForm(page: Page, values: typeof VALUES) {
  await nameField(page).fill(values.name)
  await emailField(page).fill(values.email)
  await basedField(page).fill(values.location)
  await linkField(page).fill(values.link)
  await noteField(page).fill(values.note)
}

async function expectValues(page: Page, values: typeof VALUES) {
  await expect(nameField(page)).toHaveValue(values.name)
  await expect(emailField(page)).toHaveValue(values.email)
  await expect(basedField(page)).toHaveValue(values.location)
  await expect(linkField(page)).toHaveValue(values.link)
  await expect(noteField(page)).toHaveValue(values.note)
}

/** Opens the system picker from `control` (the zone or "Replace") and picks `file` there. */
async function pickThrough(page: Page, control: Locator, file: Payload) {
  const chooser = page.waitForEvent('filechooser')
  await control.click()
  await (await chooser).setFiles(file)
}

/** Gives the form a file through its hidden input, as a pick does. */
const pickFile = (page: Page, file: Payload) =>
  form(page).locator('input[type="file"]').setInputFiles(file)

/**
 * Drops a file on `target` as a browser does, a `dragover` then a `drop`, and reports whether the
 * page took each (its default prevented): a drop the page leaves alone makes the browser open the
 * file in place of the page. A file is built in the page, with `size` bytes.
 */
const dropOn = (target: Locator, file: { name: string; type: string; size: number }) =>
  target.evaluate((el, dropped) => {
    const transfer = new DataTransfer()
    transfer.items.add(
      new File([new Uint8Array(dropped.size)], dropped.name, { type: dropped.type }),
    )
    const init = { bubbles: true, cancelable: true, dataTransfer: transfer }
    const over = new DragEvent('dragover', init)
    el.dispatchEvent(over)
    const drop = new DragEvent('drop', init)
    el.dispatchEvent(drop)
    return { dragover: over.defaultPrevented, drop: drop.defaultPrevented }
  }, file)

/**
 * Scrolls until Send sits just under the bar (as far as the page goes): a visitor who has scrolled
 * down to the button, with the top of the form above the screen or under the bar.
 */
const scrollSendUnderBar = (page: Page) =>
  page.evaluate(() => {
    const barBottom = document.querySelector('header[data-header]')!.getBoundingClientRect().bottom
    const button = document.querySelector('#apply form button[type="submit"]')!
    window.scrollTo(0, window.scrollY + button.getBoundingClientRect().top - barBottom - 16)
  })

test.use({ viewport: { width: 1440, height: 900 } })

test.describe('Careers pages', () => {
  test('/careers answers 200 with one h1 and no console error', async ({ page }) => {
    const response = await page.goto(OPENINGS)
    expect(response?.status()).toBe(200)
    await hydrated(page)
    await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1)
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(OPENINGS_H1)
  })

  test('each role’s page answers 200 with one h1, its title, and no console error', async ({
    page,
  }) => {
    for (const role of ROLES) {
      const response = await page.goto(`/careers/${role.slug}`)
      expect(response?.status(), role.slug).toBe(200)
      await hydrated(page)
      await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1)
      await expect(page.getByRole('heading', { level: 1 })).toHaveText(role.title)
    }
  })

  test('an unknown role is a 404', async ({ page }) => {
    // The browser logs the failed document load of the 404 itself.
    errors.expect('status of 404')
    const response = await page.goto('/careers/nope')
    expect(response?.status()).toBe(404)
    await expect(
      page.getByRole('heading', { level: 1, name: "There's nothing at this address." }),
    ).toBeVisible()
  })

  for (const route of [OPENINGS, ROLE]) {
    for (const width of [375, 768]) {
      test(`${route} does not scroll sideways at ${width} px`, async ({ page }) => {
        await page.setViewportSize({ width, height: 800 })
        await open(page, route)
        expect(await sideways(page)).toBeLessThanOrEqual(0)
      })
    }

    test(`the Site nav marks Careers as the page you are on at ${route}`, async ({ page }) => {
      await open(page, route)
      await expect(
        siteNav(page).getByRole('link', { name: 'Careers', exact: true }),
      ).toHaveAttribute('aria-current', 'page')
      await expect(siteNav(page).locator('[aria-current="page"]')).toHaveCount(1)
    })
  }

  test('a card differs between the light and the dark theme on both pages', async ({ page }) => {
    const cards = [
      // A stats card on the openings page.
      { route: OPENINGS, card: (p: Page) => main(p).locator('dl > div').first() },
      // The summary card on a role's page.
      { route: ROLE, card: summary },
    ]
    for (const { route, card } of cards) {
      const backgrounds: string[] = []
      for (const scheme of ['light', 'dark'] as const) {
        await page.emulateMedia({ colorScheme: scheme })
        await open(page, route)
        backgrounds.push(await card(page).evaluate((el) => getComputedStyle(el).backgroundColor))
      }
      expect(isTransparent(backgrounds[0]!), route).toBe(false)
      expect(isTransparent(backgrounds[1]!), route).toBe(false)
      expect(backgrounds[1], route).not.toBe(backgrounds[0])
    }
  })
})

test.describe('the openings page', () => {
  test('the hero’s link lands on the roles below the bar, the next Tab is in the search box, and a filter keeps the hash', async ({
    page,
  }) => {
    // A short viewport, so the roles are well below the fold before the click.
    await page.setViewportSize({ width: 1440, height: 700 })
    await openList(page)
    const heading = rolesSection(page).getByRole('heading', { level: 2, name: 'Open roles' })
    await expect(heading).not.toBeInViewport()

    await main(page).getByRole('link', { name: 'See 8 open roles', exact: true }).click()

    await expect(page).toHaveURL(/\/careers#open-roles$/)
    await expect(page.locator('#open-roles')).toBeFocused()
    await expect(heading).toBeInViewport()
    await expectBelowBar(page, heading)
    await page.keyboard.press('Tab')
    await expect(search(page)).toBeFocused()

    // Filtering rewrites the query and leaves the hash, so the address still opens at the roles.
    await choose(page, teamSelect(page), 'Engineering')
    await expect(page).toHaveURL(/\/careers\?team=engineering#open-roles$/)
    // With no filter left the address is the page's path, and the hash still stays.
    await choose(page, teamSelect(page), 'All teams')
    await expect(page).toHaveURL(/\/careers#open-roles$/)
    await choose(page, teamSelect(page), 'Engineering')
    await expect(page).toHaveURL(/\/careers\?team=engineering#open-roles$/)
    const address = page.url()
    await page.goto('about:blank')
    await openList(page, address)
    await expectCount(page, '3 of 8 roles')
    await expect(heading).toBeInViewport()
    await expectBelowBar(page, heading)
  })

  test('the bar is clear over the hero and solid after it', async ({ page }) => {
    await openList(page)
    await expect(bar(page)).toHaveAttribute('data-header', 'overlay')
    await expect(bar(page)).toHaveAttribute('data-clear', '')
    await expect.poll(() => barBackground(page).then(isTransparent)).toBe(true)

    await scrollToTop(main(page).getByRole('heading', { level: 2, name: 'How we work' }))
    await expect(bar(page)).not.toHaveAttribute('data-clear')
    await expect(bar(page)).toHaveAttribute('data-scrolled', '')
    await expect.poll(() => barBackground(page).then(isTransparent)).toBe(false)
  })

  test('the stats band overlaps the hero’s foot', async ({ page }) => {
    await openList(page)
    // The night hero is the page's forced-dark block; the band is the one description list.
    const hero = await rect(main(page).locator('.dark').first())
    const stats = await rect(main(page).locator('dl').first())
    expect(stats.top).toBeLessThan(hero.bottom)
    expect(stats.bottom).toBeGreaterThan(hero.bottom)
  })

  test('at 1440 the three filters are one row, one height, the search box the widest', async ({
    page,
  }) => {
    await openList(page)
    const [box, team, location] = await Promise.all([
      rect(search(page)),
      rect(teamSelect(page)),
      rect(locationSelect(page)),
    ])
    expect(team.height).toBeCloseTo(box.height, 0)
    expect(location.height).toBeCloseTo(box.height, 0)
    expect(team.top).toBeCloseTo(box.top, 0)
    expect(location.top).toBeCloseTo(box.top, 0)
    expect(box.right).toBeLessThanOrEqual(team.left)
    expect(team.right).toBeLessThanOrEqual(location.left)
    expect(box.width).toBeGreaterThan(team.width)
  })

  test('at 375 the search box sits above the two selects, all one height', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 800 })
    await openList(page)
    const [box, team, location] = await Promise.all([
      rect(search(page)),
      rect(teamSelect(page)),
      rect(locationSelect(page)),
    ])
    expect(team.height).toBeCloseTo(box.height, 0)
    expect(location.height).toBeCloseTo(box.height, 0)
    expect(box.bottom).toBeLessThanOrEqual(team.top)
    expect(location.top).toBeCloseTo(team.top, 0)
    expect(team.right).toBeLessThanOrEqual(location.left)
  })

  for (const width of [1440, 768]) {
    test(`at ${width} each control has its label line just above it, the three lines on one line in one look, the controls on one line`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 900 })
      await openList(page)
      const [box, team, location, countLine, teamName, locationName] = await Promise.all([
        rect(search(page)),
        rect(teamSelect(page)),
        rect(locationSelect(page)),
        rect(count(page)),
        rect(teamLabel(page)),
        rect(locationLabel(page)),
      ])
      const pairs = [
        [box, countLine],
        [team, teamName],
        [location, locationName],
      ] as const
      for (const [control, line] of pairs) {
        // Just above its control, in its column.
        expect(line.bottom).toBeLessThanOrEqual(control.top)
        expect(control.top - line.bottom).toBeLessThan(16)
        expect(line.left).toBeCloseTo(control.left, 0)
        // The same gap above each control.
        expect(control.top - line.bottom).toBeCloseTo(box.top - countLine.bottom, 0)
      }
      // One line of labels, one row of controls of one height.
      expect(teamName.top).toBeCloseTo(countLine.top, 0)
      expect(locationName.top).toBeCloseTo(countLine.top, 0)
      expect(team.top).toBeCloseTo(box.top, 0)
      expect(location.top).toBeCloseTo(box.top, 0)
      expect(team.height).toBeCloseTo(box.height, 0)
      expect(location.height).toBeCloseTo(box.height, 0)
      // The count is drawn as the selects' labels are.
      const look = (target: Locator) =>
        target.evaluate((el) => {
          const style = getComputedStyle(el)
          return [style.fontSize, style.fontWeight, style.lineHeight, style.color].join(' ')
        })
      const countLook = await look(count(page))
      expect(await look(teamLabel(page))).toBe(countLook)
      expect(await look(locationLabel(page))).toBe(countLook)
    })
  }

  test('at 375 the count sits above the search box, the search box above the two labels, each label above its select', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 375, height: 800 })
    await openList(page)
    const [box, team, location, countLine, teamName, locationName] = await Promise.all([
      rect(search(page)),
      rect(teamSelect(page)),
      rect(locationSelect(page)),
      rect(count(page)),
      rect(teamLabel(page)),
      rect(locationLabel(page)),
    ])
    expect(countLine.bottom).toBeLessThanOrEqual(box.top)
    expect(box.top - countLine.bottom).toBeLessThan(16)
    expect(countLine.left).toBeCloseTo(box.left, 0)
    expect(box.bottom).toBeLessThanOrEqual(teamName.top)
    expect(box.bottom).toBeLessThanOrEqual(locationName.top)
    for (const [control, line] of [
      [team, teamName],
      [location, locationName],
    ] as const) {
      expect(line.bottom).toBeLessThanOrEqual(control.top)
      expect(control.top - line.bottom).toBeCloseTo(box.top - countLine.bottom, 0)
      expect(line.left).toBeCloseTo(control.left, 0)
    }
    expect(locationName.top).toBeCloseTo(teamName.top, 0)
  })

  for (const width of [1440, 375]) {
    test(`at ${width} "Clear filters" ends the count’s line above the search box, and nothing moves when it comes`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 900 })
      await openList(page)
      // Measured from the section's heading: opening a select may scroll the page.
      const heading = rolesSection(page).getByRole('heading', { level: 2 })
      const offsets = async () => {
        const [top, box, team, countLine, firstGroup] = await Promise.all([
          rect(heading).then((r) => r.top),
          rect(search(page)),
          rect(teamSelect(page)),
          rect(count(page)),
          rect(teamHeadings(page).first()),
        ])
        return {
          box: box.top - top,
          team: team.top - top,
          count: countLine.top - top,
          firstGroup: firstGroup.top - top,
        }
      }
      const before = await offsets()
      await choose(page, teamSelect(page), 'Engineering')
      await expectCount(page, '3 of 8 roles')
      await expect(clearFilters(page)).toHaveCount(1)
      const [box, team, countLine, clear] = await Promise.all([
        rect(search(page)),
        rect(teamSelect(page)),
        rect(count(page)),
        rect(clearFilters(page)),
      ])
      // On the count's line, after the count, its end the search box's end.
      expect(clear.top).toBeCloseTo(countLine.top, 0)
      expect(clear.left).toBeGreaterThan(countLine.right)
      expect(Math.abs(clear.right - box.right)).toBeLessThanOrEqual(1)
      // Above the search box, and left of the Team column from `md`.
      expect(clear.bottom).toBeLessThanOrEqual(box.top)
      if (width === 1440) expect(clear.right).toBeLessThanOrEqual(team.left)
      // The label line, the controls and the list stay where they were.
      const after = await offsets()
      expect(after.count).toBeCloseTo(before.count, 0)
      expect(after.box).toBeCloseTo(before.box, 0)
      expect(after.team).toBeCloseTo(before.team, 0)
      expect(after.firstGroup).toBeCloseTo(before.firstGroup, 0)
    })
  }

  test('a click on the search box’s magnifier puts focus in the box', async ({ page }) => {
    await openList(page)
    await scrollToTop(search(page), 300)
    await expect(search(page)).not.toBeFocused()
    // The magnifier lets clicks through to the input: the mouse, not a locator click, which
    // would wait for the icon itself to take the click.
    const magnifier = main(page)
      .getByRole('search', { name: 'Search roles' })
      .locator('svg')
      .first()
    const box = await rect(magnifier)
    await page.mouse.click(box.left + box.width / 2, box.top + box.height / 2)
    await expect(search(page)).toBeFocused()
  })

  for (const width of [1440, 375]) {
    test(`a role’s pay band is ${width === 1440 ? 'at the end of its row' : 'under its line'} at ${width} px`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 800 })
      await openList(page)
      const row = rolesSection(page)
        .getByRole('listitem')
        .filter({ has: page.getByRole('link', { name: ROLE_TITLE }) })
      const title = await rect(row.getByRole('link', { name: ROLE_TITLE }))
      const line = await rect(row.getByText('Remote, Europe · Full-time', { exact: true }))
      // Two copies, one for each width; the other is not displayed.
      const shown = row.getByText('€95k to €120k', { exact: true }).filter({ visible: true })
      await expect(shown).toHaveCount(1)
      const pay = await rect(shown)
      const li = await rect(row)
      if (width === 1440) {
        expect(pay.left).toBeGreaterThan(Math.max(title.right, line.right))
        expect(pay.right).toBeGreaterThan(li.right - 64)
        expect(pay.top).toBeGreaterThan(li.top)
        expect(pay.bottom).toBeLessThan(li.bottom)
      } else {
        expect(pay.top).toBeGreaterThanOrEqual(line.bottom - 1)
        expect(pay.left).toBeCloseTo(line.left, 0)
      }
    })
  }

  test('typing narrows the list key by key, keeps focus and every character, and the address follows without a history entry', async ({
    page,
  }) => {
    await openList(page)
    await expectCount(page, '8 open roles')
    const entries = await historyLength(page)

    await search(page).pressSequentially('wri')
    // The search commits 300 ms after the last key: the address shows it, and the list follows.
    await expect(page).toHaveURL(/\/careers\?q=wri$/)
    await expectCount(page, '1 of 8 roles')
    // Further keys while the address and the list catch up.
    await search(page).pressSequentially('ter', { delay: 60 })

    await expect(page).toHaveURL(/\/careers\?q=writer$/)
    await expect(search(page)).toHaveValue('writer')
    await expect(search(page)).toBeFocused()
    await expectCount(page, '1 of 8 roles')
    await expect(roleLinks(page)).toHaveText(['Technical Writer'])
    await expect(teamHeadings(page)).toHaveText(['Product 1 role'])
    expect(await historyLength(page)).toBe(entries)
  })

  test('each select narrows the list and writes its parameter', async ({ page }) => {
    await openList(page)
    const entries = await historyLength(page)
    await expect(teamSelect(page)).toHaveText('All teams')
    await expect(locationSelect(page)).toHaveText('All locations')

    await choose(page, teamSelect(page), 'Engineering')
    await expect(page).toHaveURL(/\/careers\?team=engineering$/)
    await expectCount(page, '3 of 8 roles')
    await expect(teamHeadings(page)).toHaveText(['Engineering 3 roles'])

    await choose(page, locationSelect(page), 'Africa')
    await expect(page).toHaveURL(/\/careers\?team=engineering&location=africa$/)
    await expectCount(page, '1 of 8 roles')
    await expect(roleLinks(page)).toHaveText(['Staff Engineer, Deploy Pipeline'])

    await choose(page, teamSelect(page), 'All teams')
    await expect(page).toHaveURL(/\/careers\?location=africa$/)
    await expectCount(page, '5 of 8 roles')
    await expect(teamHeadings(page)).toHaveText([
      'Engineering 1 role',
      'Design 1 role',
      'Community 1 role',
      'Customers 1 role',
      'Product 1 role',
    ])
    expect(await historyLength(page)).toBe(entries)
  })

  test('"Clear filters" resets all three, empties the query and focuses the search box', async ({
    page,
  }) => {
    await openList(page, '/careers?q=engineer&team=engineering&location=europe')
    const entries = await historyLength(page)
    await expectCount(page, '2 of 8 roles')
    await expect(search(page)).toHaveValue('engineer')
    // On the count's line while something matches; no dashed box.
    await expect(clearFilters(page)).toHaveCount(1)
    await expect(emptyBox(page)).toHaveCount(0)

    await clearFilters(page).click()

    await expectCount(page, '8 open roles')
    await expect(page).toHaveURL(/\/careers$/)
    await expect(search(page)).toHaveValue('')
    await expect(search(page)).toBeFocused()
    await expect(teamSelect(page)).toHaveText('All teams')
    await expect(locationSelect(page)).toHaveText('All locations')
    await expect(clearFilters(page)).toHaveCount(0)
    await expect(roleLinks(page)).toHaveCount(8)
    expect(await historyLength(page)).toBe(entries)
  })

  test('a filtered address loads applied', async ({ page }) => {
    await openList(page, '/careers?team=engineering&location=europe')
    await expectCount(page, '2 of 8 roles')
    await expect(teamSelect(page)).toHaveText('Engineering')
    await expect(locationSelect(page)).toHaveText('Europe')
    await expect(roleLinks(page)).toHaveText([
      'Senior Platform Engineer',
      'Staff Engineer, Deploy Pipeline',
    ])
  })

  test('a team that names nothing loads as all teams', async ({ page }) => {
    await openList(page, '/careers?team=nope')
    await expectCount(page, '8 open roles')
    await expect(teamSelect(page)).toHaveText('All teams')
    await expect(clearFilters(page)).toHaveCount(0)
    await expect(roleLinks(page)).toHaveCount(8)
  })

  test('the empty result offers the one "Clear filters", which brings every role back', async ({
    page,
  }) => {
    await openList(page)
    await choose(page, teamSelect(page), 'Design')
    await choose(page, locationSelect(page), 'Asia-Pacific')
    await expectCount(page, '0 of 8 roles')
    await expect(emptyBox(page)).toBeVisible()
    await expect(teamHeadings(page)).toHaveCount(0)
    // One way back, in the box, never a second on the count's line.
    await expect(clearFilters(page)).toHaveCount(1)
    await expect(emptyBox(page).getByRole('button', { name: 'Clear filters' })).toBeVisible()

    await clearFilters(page).click()

    await expectCount(page, '8 open roles')
    await expect(search(page)).toBeFocused()
    await expect(emptyBox(page)).toHaveCount(0)
    await expect(page).toHaveURL(/\/careers$/)
  })

  test('the closing band’s "Write to us" opens Contact with "Something else" chosen', async ({
    page,
  }) => {
    await openList(page)
    await main(page).getByRole('link', { name: 'Write to us', exact: true }).click()
    await expect(page).toHaveURL(/\/contact\/side-by-side\?topic=other$/)
    await expect(
      page.getByRole('heading', { level: 1, name: 'Talk to the people who build Kemo' }),
    ).toBeVisible()
    await expect(
      main(page).getByRole('radio', { name: 'Something else', exact: true }),
    ).toBeChecked()
  })

  test('a row leads to its role’s page', async ({ page }) => {
    await openList(page)
    await roleLinks(page).filter({ hasText: 'Product Designer' }).click()
    await expect(page).toHaveURL(/\/careers\/product-designer$/)
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Product Designer')
  })

  test('the bar’s Careers link clears the filters and the query', async ({ page }) => {
    await openList(page, '/careers?q=engineer&team=engineering')
    await expectCount(page, '3 of 8 roles')
    await expect(search(page)).toHaveValue('engineer')

    await siteNav(page).getByRole('link', { name: 'Careers', exact: true }).click()

    await expect(page).toHaveURL(/\/careers$/)
    await expectCount(page, '8 open roles')
    await expect(search(page)).toHaveValue('')
    await expect(teamSelect(page)).toHaveText('All teams')
    await expect(roleLinks(page)).toHaveCount(8)
  })

  test('Back from a role brings the filtered list back', async ({ page }) => {
    await openList(page)
    await choose(page, teamSelect(page), 'Design')
    await expectCount(page, '1 of 8 roles')
    await roleLinks(page).filter({ hasText: 'Product Designer' }).click()
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Product Designer')

    await page.goBack()

    await expect(page).toHaveURL(/\/careers\?team=design$/)
    await expectCount(page, '1 of 8 roles')
    await expect(teamSelect(page)).toHaveText('Design')
    await expect(roleLinks(page)).toHaveText(['Product Designer'])
  })

  test('Back from a role reached after the hero’s link brings the openings page back', async ({
    page,
  }) => {
    await openList(page)
    await main(page).getByRole('link', { name: 'See 8 open roles', exact: true }).click()
    await expect(page).toHaveURL(/\/careers#open-roles$/)
    await roleLinks(page).filter({ hasText: 'Product Designer' }).click()
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Product Designer')

    await page.goBack()

    await expect(page).toHaveURL(/\/careers#open-roles$/)
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(OPENINGS_H1)
    await expectCount(page, '8 open roles')
  })

  test('Forward after Back from the hero’s link and a search brings the list and the address back in step', async ({
    page,
  }) => {
    await openList(page)
    await main(page).getByRole('link', { name: 'See 8 open roles', exact: true }).click()
    await expect(page).toHaveURL(/\/careers#open-roles$/)
    await routerHasEntry(page)
    await page.goBack()
    await expect(page).toHaveURL(/\/careers$/)
    await search(page).pressSequentially('wri')
    // The search commits 300 ms after the last key.
    await expect(page).toHaveURL(/\/careers\?q=wri$/)
    await expectCount(page, '1 of 8 roles')

    await page.goForward()

    // The entry the hero's link made, as it was: no query, every role.
    await expect(page).toHaveURL(/\/careers#open-roles$/)
    await expectCount(page, '8 open roles')
    await expect(search(page)).toHaveValue('')
  })
})

test.describe('a role’s page', () => {
  test('at 1440 the summary card is in the second column and stays below the bar while the text scrolls', async ({
    page,
  }) => {
    await open(page, ROLE)
    const text = main(page).getByRole('heading', { level: 2, name: 'The role', exact: true })
    const card = summary(page)
    expect((await rect(card)).left).toBeGreaterThan((await rect(text)).right)

    const at = async (heading: string) => {
      await scrollToTop(main(page).getByRole('heading', { level: 2, name: heading }), 300)
      const [barBottom, box] = await edges(page, card)
      return { scrollY: await page.evaluate(() => window.scrollY), gap: box.top - barBottom, box }
    }
    const first = await at('What we look for')
    const second = await at('What you get')
    expect(second.scrollY - first.scrollY).toBeGreaterThan(150)
    // Pinned: the same distance under the bar at both places, whole and on screen.
    expect(first.gap).toBeGreaterThan(0)
    expect(second.gap).toBeCloseTo(first.gap, 0)
    expect(second.box.bottom).toBeLessThanOrEqual(second.box.viewport)
  })

  test('at 375 the summary card comes before the text', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 800 })
    await open(page, ROLE)
    const card = await rect(summary(page))
    const title = await rect(page.getByRole('heading', { level: 1 }))
    const text = await rect(
      main(page).getByRole('heading', { level: 2, name: 'The role', exact: true }),
    )
    expect(card.top).toBeGreaterThan(title.bottom)
    expect(card.bottom).toBeLessThanOrEqual(text.top)
    expect(card.left).toBeCloseTo(text.left, 0)
  })

  for (const width of [375, 768, 1440]) {
    test(`the summary card’s button is ${width === 768 ? 'its own width' : 'the card’s width'} at ${width} px`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 900 })
      await open(page, ROLE)
      const inner = await summary(page).evaluate((el) => {
        const style = getComputedStyle(el)
        return (
          el.getBoundingClientRect().width -
          parseFloat(style.paddingLeft) -
          parseFloat(style.paddingRight) -
          parseFloat(style.borderLeftWidth) -
          parseFloat(style.borderRightWidth)
        )
      })
      const button = await rect(applyButton(page))
      if (width === 768) {
        // The card runs the page's width here: a button that wide would be a bar.
        expect(button.width).toBeLessThan(inner / 2)
      } else {
        expect(button.width).toBeCloseTo(inner, 0)
      }
    })
  }

  for (const width of [1440, 375]) {
    for (const how of ['click', 'Enter'] as const) {
      test(`the summary card’s button by ${how} puts focus in Full name below the bar at ${width} px`, async ({
        page,
      }) => {
        await page.setViewportSize({ width, height: 800 })
        await open(page, ROLE)
        // Full name starts under the bar (at 1440, where the page stops scrolling, partly; at 375
        // wholly), so the step proves where the page puts it and not where the browser would
        // centre a field it has to bring in from off screen.
        await scrollToTop(nameField(page), 8)
        await expect(nameField(page)).toBeInViewport()
        if (width === 375) await expectWhollyUnderOrAboveBar(page, nameField(page))
        else await expectUnderOrAboveBar(page, nameField(page))

        if (how === 'Enter') {
          // Focus without scrolling, as when the reader's cursor reaches it.
          await applyButton(page).evaluate((el) =>
            (el as HTMLElement).focus({ preventScroll: true }),
          )
          await page.keyboard.press('Enter')
        } else {
          // A click with the page where it is. On a phone the button is pages above; at 1440 the
          // card, pinned beside the text, leaves with its column this near the page's foot (known
          // issue C2), so a pointer click would depend on the window's height. The summary
          // button's pointer clicks are the crumbs' Back test and the after-a-send test.
          await applyButton(page).dispatchEvent('click')
        }

        await expect(page).toHaveURL(/#apply$/)
        await expect(nameField(page)).toBeFocused()
        await expectWhollyBelowBar(page, nameField(page))
        // The card itself is brought below the bar, not only its first field.
        await expectBelowBar(page, applyCard(page))
      })
    }
  }

  test('the crumbs lead back to the openings page', async ({ page }) => {
    await open(page, ROLE)
    await main(page)
      .getByRole('navigation', { name: /breadcrumb/i })
      .getByRole('link', { name: 'Careers', exact: true })
      .click()
    await expect(page).toHaveURL(/\/careers$/)
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(OPENINGS_H1)
  })

  test('Back from the openings page, reached through the crumbs after the summary button, brings the role back', async ({
    page,
  }) => {
    await open(page, ROLE)
    await applyButton(page).click()
    await expect(page).toHaveURL(/\/careers\/senior-platform-engineer#apply$/)
    await expect(nameField(page)).toBeFocused()
    await main(page)
      .getByRole('navigation', { name: /breadcrumb/i })
      .getByRole('link', { name: 'Careers', exact: true })
      .click()
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(OPENINGS_H1)

    await page.goBack()

    await expect(page).toHaveURL(/\/careers\/senior-platform-engineer#apply$/)
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(ROLE_TITLE)
  })
})

test.describe('the apply form', () => {
  // At 1440 a shorter viewport, so the page scrolls far enough to hide Full name under the bar.
  for (const [width, height] of [
    [1440, 700],
    [375, 800],
  ] as const) {
    test(`an empty Send names the four missing fields and focuses Full name below the bar at ${width} px`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height })
      await open(page, ROLE)
      // Full name wholly hidden under the bar, Send in sight.
      await scrollToTop(nameField(page), 8)
      await expect(nameField(page)).toBeInViewport()
      await expectWhollyUnderOrAboveBar(page, nameField(page))
      await expect(send(page)).toBeInViewport({ ratio: 1 })
      // Nothing is validated before Send.
      await expect(form(page).getByText('Enter your name.')).toHaveCount(0)

      await send(page).click()

      await expect(nameField(page)).toBeFocused()
      for (const message of [
        'Enter your name.',
        'Enter a valid email address.',
        'Say where you are based.',
        'Attach your CV.',
      ]) {
        await expect(form(page).getByText(message, { exact: true })).toBeVisible()
      }
      await expect(nameField(page)).toHaveAccessibleDescription('Enter your name.')
      await expect(emailField(page)).toHaveAccessibleDescription('Enter a valid email address.')
      await expect(basedField(page)).toHaveAccessibleDescription('Say where you are based.')
      await expect(cvLine(page)).toHaveText('Attach your CV.')
      await expect(zone(page)).toHaveAccessibleDescription(/Attach your CV\./)
      await expect(form(page).locator('[aria-invalid="true"]')).toHaveCount(4)
      await expectWhollyBelowBar(page, nameField(page))
    })
  }

  test('no red before Send: an emptied Full name keeps the border of a field not yet touched', async ({
    page,
  }) => {
    await open(page, ROLE)
    const untouched = await settledBorderColor(basedField(page))
    await nameField(page).pressSequentially('Priya')
    await nameField(page).press('ControlOrMeta+a')
    await nameField(page).press('Backspace')
    await expect(nameField(page)).toHaveValue('')
    await nameField(page).press('Tab')
    await expect(nameField(page)).not.toBeFocused()

    expect(await settledBorderColor(nameField(page))).toBe(untouched)
    await expect(form(page).getByText('Enter your name.')).toHaveCount(0)
  })

  test('a PDF chosen through the picker shows its row in place of the zone', async ({ page }) => {
    await open(page, ROLE)
    await expect(zone(page)).toHaveAccessibleDescription(/^Required/)

    await pickThrough(page, zone(page), CV)

    const row = cvRow(page, CV.name)
    await expect(row).toBeVisible()
    await expect(row).toContainText('184 kB')
    await expect(row.getByRole('button', { name: 'Replace', exact: true })).toBeVisible()
    await expect(row.getByRole('button', { name: `Remove ${CV.name}`, exact: true })).toBeVisible()
    await expect(zone(page)).toHaveCount(0)
    await expect(
      form(page).getByText('One PDF or Word file, up to 5 MB', { exact: true }),
    ).toBeVisible()
    await expect(cvLine(page)).toHaveText('')
  })

  test('with a file chosen, one too large and one of the wrong kind are refused and the chosen file stays', async ({
    page,
  }) => {
    await open(page, ROLE)
    await pickFile(page, CV)
    await expect(cvRow(page, CV.name)).toBeVisible()

    // 5 MB and one byte, through "Replace".
    await pickThrough(page, replace(page), pdf('cv-scanned.pdf', CV_MAX_BYTES + 1))
    await expect(cvLine(page)).toHaveText(refused('cv-scanned.pdf'))
    await expect(cvRow(page, CV.name)).toBeVisible()
    await expect(cvRow(page, 'cv-scanned.pdf')).toHaveCount(0)
    // The control that keeps focus is described by the chosen file's name, the refusal, then the
    // rule.
    await expect(replace(page)).toHaveAccessibleDescription(
      `${CV.name} ${refused('cv-scanned.pdf')} One PDF or Word file, up to 5 MB`,
    )

    // A zip, through "Replace" again.
    await pickThrough(page, replace(page), {
      name: 'portfolio.zip',
      mimeType: 'application/zip',
      buffer: Buffer.alloc(2048, 1),
    })
    await expect(cvLine(page)).toHaveText(refused('portfolio.zip'))
    await expect(cvRow(page, CV.name)).toBeVisible()
    await expect(form(page).getByRole('listitem')).toHaveCount(1)

    // A good file through "Replace" takes the chosen one's place and clears the refusal.
    await pickThrough(page, replace(page), {
      name: 'priya-raman-cv.docx',
      mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      buffer: Buffer.alloc(52_000, 1),
    })
    await expect(cvRow(page, 'priya-raman-cv.docx')).toBeVisible()
    await expect(form(page).getByRole('listitem')).toHaveCount(1)
    await expect(cvLine(page)).toHaveText('')
  })

  test('removing the chosen file brings the zone back, focused', async ({ page }) => {
    await open(page, ROLE)
    await pickFile(page, CV)
    await form(page)
      .getByRole('button', { name: `Remove ${CV.name}`, exact: true })
      .click()
    await expect(zone(page)).toBeFocused()
    await expect(cvRow(page, CV.name)).toHaveCount(0)
  })

  test('a file dropped on the chosen row does not navigate away, and what is typed stays', async ({
    page,
  }) => {
    await open(page, ROLE)
    await fillForm(page, VALUES)
    await pickFile(page, CV)
    const address = page.url()

    // A refused file: the page takes the drop, says why and keeps the chosen file.
    expect(
      await dropOn(cvRow(page, CV.name), {
        name: 'portfolio.zip',
        type: 'application/zip',
        size: 2048,
      }),
    ).toEqual({
      dragover: true,
      drop: true,
    })
    await expect(cvLine(page)).toHaveText(refused('portfolio.zip'))
    await expect(cvRow(page, CV.name)).toBeVisible()

    // An accepted file: the page takes the drop, and the file takes the chosen one's place.
    expect(
      await dropOn(cvRow(page, CV.name), {
        name: 'priya-raman-cv-2026.pdf',
        type: 'application/pdf',
        size: 90_000,
      }),
    ).toEqual({
      dragover: true,
      drop: true,
    })
    await expect(cvRow(page, 'priya-raman-cv-2026.pdf')).toBeVisible()
    await expect(cvLine(page)).toHaveText('')

    expect(page.url()).toBe(address)
    await expectValues(page, VALUES)
  })

  for (const width of [1440, 375]) {
    test(`a failed send keeps everything, the file included, and shows the alert in view at ${width} px; a corrected name then sends`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 800 })
      await open(page, ROLE)
      const values = { ...VALUES, name: 'Priya Failsworth' }
      await fillForm(page, values)
      await pickFile(page, CV)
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
      await expect(cvRow(page, CV.name)).toBeVisible()
      await expect(send(page)).toHaveText('Send application')
      await expect(send(page)).toBeEnabled()
      await expect(sentHeading(page)).toHaveCount(0)

      await nameField(page).fill(VALUES.name)
      await send(page).click()
      await expect(sentHeading(page)).toBeFocused()
    })
  }

  // At 1440 a short viewport, so the page, shorter once the form has gone, still scrolls as far
  // as it did when Send was pressed.
  for (const [width, height] of [
    [1440, 560],
    [375, 800],
  ] as const) {
    test(`a good send at ${width} px confirms with the heading focused below the bar`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height })
      await open(page, ROLE)
      await fillForm(page, VALUES)
      await pickFile(page, CV)
      // The card's top 80 px above the screen, Send in sight: the confirmation's heading, drawn
      // near the card's top in place of the form, appears hidden under the bar. (A heading that
      // appears above the screen is centred by Chrome whatever the page does.)
      await scrollToTop(applyCard(page), -80)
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
      // The form, its heading and its line are gone.
      await expect(form(page)).toHaveCount(0)
      await expect(
        applyCard(page).getByRole('heading', { name: 'Apply for this role' }),
      ).toHaveCount(0)
      const status = confirmation(page).getByRole('status')
      await expect(status.locator(':scope > *')).toHaveText([
        'Thanks, Priya.',
        REPLY,
        'We will write to priya@northwind.example.',
      ])
      await expect(confirmation(page).locator('dt')).toHaveText(['Role', 'CV'])
      await expect(confirmation(page).locator('dd')).toHaveText([ROLE_TITLE, CV.name])
    })
  }

  test('after a send the summary button focuses the confirmation, and "See all open roles" leads back', async ({
    page,
  }) => {
    await open(page, ROLE)
    await fillForm(page, VALUES)
    await pickFile(page, CV)
    await send(page).click()
    await expect(sentHeading(page)).toBeFocused()

    await page.evaluate(() => window.scrollTo(0, 0))
    await applyButton(page).click()
    await expect(sentHeading(page)).toBeFocused()
    await expectWhollyBelowBar(page, sentHeading(page))

    await confirmation(page).getByRole('link', { name: 'See all open roles', exact: true }).click()
    await expect(page).toHaveURL(/\/careers$/)
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(OPENINGS_H1)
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
    await open(page, ROLE)
    await fillForm(page, VALUES)
    await pickFile(page, CV)
    const sends = () => page.evaluate(() => (window as unknown as { sends: number }).sends)
    const before = await sends()

    await send(page).dblclick()

    await expect(sentHeading(page)).toBeFocused()
    await expect(confirmation(page)).toHaveCount(1)
    expect(await sends()).toBe(before + 1)
  })
})
