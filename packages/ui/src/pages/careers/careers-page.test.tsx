import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent, { type UserEvent } from '@testing-library/user-event'
import type { ComponentProps } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { css } from '../../../styled-system/css'
import { SelectField } from '../../components/forms/form-fields'
import { Hero } from '../../components/marketing'
import { CareersPage } from './careers-page'
import { careersLabels } from './content'
import { testChrome, testContent, testJobs, testLocations, testTeams } from './test-content'
import type { CareersContent, CareersFilters, CareersJob, CareersPageProps } from './types'

const base: CareersPageProps = {
  chrome: testChrome,
  content: testContent,
  teams: testTeams,
  locations: testLocations,
  jobs: testJobs,
  jobHref: (job) => `/careers/${job.slug}`,
}
const none: CareersFilters = { q: '', team: '', location: '' }

function renderPage(props: Partial<CareersPageProps> = {}, user = userEvent.setup()) {
  const view = render(<CareersPage {...base} {...props} />)
  const rerender = (next: Partial<CareersPageProps>) =>
    view.rerender(<CareersPage {...base} {...props} {...next} />)
  return { user, ...view, rerender }
}

function HostAnchor({ href, ...rest }: ComponentProps<'a'> & { href: string }) {
  return <a data-host="yes" href={href} {...rest} />
}

const roles = () => screen.getByRole('region', { name: 'Open roles' })
const search = () => screen.getByRole('searchbox', { name: 'Search roles' })
const searchForm = () => screen.getByRole('search', { name: 'Search roles' })
const teamSelect = () => screen.getByRole('combobox', { name: 'Team' })
const locationSelect = () => screen.getByRole('combobox', { name: 'Location' })
const groups = () =>
  within(roles())
    .queryAllByRole('heading', { level: 3 })
    .map((h) => h.textContent)
const rowTitles = () =>
  within(roles())
    .queryAllByRole('link')
    .map((link) => link.textContent)
const clearButtons = () => within(roles()).queryAllByRole('button', { name: 'Clear filters' })
/** The classes a `SelectField`'s root and label get with no prop beyond the required ones. */
function defaultSelectClasses() {
  const { container, unmount } = render(
    <SelectField label="x" options={[]} value="" onChange={() => {}} />,
  )
  const label = container.querySelector('label')!
  const classes = { root: label.parentElement!.className, label: label.className }
  unmount()
  return classes
}

/** The hero: the child of the page's body (under `main`'s wrapper) that holds the `h1`. */
function heroOf() {
  const hero = screen.getByRole('heading', { level: 1 }).closest<HTMLElement>('main > div > *')
  expect(hero).not.toBeNull()
  return hero!
}

/** The classes `Hero` gives its root for `overlap`, from a `Hero` rendered on its own. */
function heroClass(overlap: boolean) {
  const { container, unmount } = render(<Hero title="x" overlap={overlap} />)
  const className = (container.firstElementChild as HTMLElement).className
  unmount()
  return className
}

/** The classes of the stack holding a `Hero`'s `h1` for `align`, from a `Hero` rendered on its own. */
function heroStackClass(align: 'center' | 'start') {
  const { unmount } = render(<Hero title="x" align={align} />)
  const className = screen.getByRole('heading', { level: 1 }).parentElement!.className
  unmount()
  return className
}

/** The visible count above the search box (the hidden status says the same and is left out). */
function countLine() {
  const lines = within(roles())
    .queryAllByText(/^(\d+ open roles?|\d+ of \d+ roles?)$/)
    .filter((el) => el.getAttribute('role') !== 'status')
  expect(lines.length).toBeLessThanOrEqual(1)
  return lines[0] ?? null
}
const count = () => countLine()?.textContent ?? null

/** The page's landmarks and headings in document order, the stats band as `stats`. */
const outline = () =>
  [...document.querySelectorAll('h1, dl, h2')].map((el) =>
    el.tagName === 'DL' ? 'stats' : el.textContent,
  )
const fullOutline = [
  testContent.hero.title,
  'stats',
  'How we work',
  'Open roles',
  "Don't see your role?",
]

async function choose(user: UserEvent, trigger: HTMLElement, option: string) {
  await user.click(trigger)
  await user.click(await screen.findByRole('option', { name: option }))
  // The closing select hands focus back to its trigger a moment later.
  await waitFor(() => expect(trigger).toHaveFocus())
}

describe('CareersPage', () => {
  it('has one h1, then the stats, How we work, Open roles and the closing band', () => {
    renderPage()
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1)
    expect(outline()).toEqual(fullOutline)
    expect(document.querySelector('dl')).toHaveAccessibleName('Kemo in numbers')
    expect(screen.getByText('What you can count on, whatever the role.')).toBeInTheDocument()
  })

  it.each([
    ['stats', 'stats'],
    ['values', 'How we work'],
    ['closing', "Don't see your role?"],
  ] as const)('omitting %s removes that section and nothing else', (key, mark) => {
    const content = { ...testContent }
    delete content[key]
    renderPage({ content })
    expect(outline()).toEqual(fullOutline.filter((entry) => entry !== mark))
  })

  it('omits a section whose list is empty, heading included', () => {
    renderPage({
      content: {
        ...testContent,
        stats: { label: 'Kemo in numbers', items: [] },
        values: { title: 'How we work', items: [] },
      },
    })
    expect(outline()).toEqual([testContent.hero.title, 'Open roles', "Don't see your role?"])
  })

  it('draws the hero’s words and link at the start, as the playback does', () => {
    const [start, center] = [heroStackClass('start'), heroStackClass('center')]
    expect(start).not.toBe(center)
    renderPage()
    expect(screen.getByRole('heading', { level: 1 }).parentElement!.className).toBe(start)
  })

  it('gives the hero overlap exactly when the stats band renders', () => {
    const [overlapping, plain] = [heroClass(true), heroClass(false)]
    expect(overlapping).not.toBe(plain)
    const view = renderPage()
    expect(heroOf().className).toBe(overlapping)
    view.unmount()
    const withoutStats = { ...testContent }
    delete withoutStats.stats
    for (const content of [
      { ...testContent, stats: { label: 'Kemo in numbers', items: [] } },
      withoutStats,
    ]) {
      const next = renderPage({ content })
      expect(document.querySelector('dl')).toBeNull()
      expect(heroOf().className).toBe(plain)
      next.unmount()
    }
  })

  it('sets the overlay header, over a chrome that sets its own', () => {
    renderPage({ chrome: { ...testChrome, header: 'static' } as typeof testChrome })
    expect(screen.getByRole('banner')).toHaveAttribute('data-header', 'overlay')
  })

  it('the hero link names the number of roles and leads to the roles section, which takes focus', () => {
    const view = renderPage()
    const link = within(heroOf()).getByRole('link', { name: 'See 8 open roles' })
    expect(link).toHaveAttribute('href', '#open-roles')
    // Named by its heading, focusable by script and by the hash, without a ring of its own.
    const section = roles()
    expect(section).toHaveAttribute('id', 'open-roles')
    expect(section).toHaveAttribute('tabindex', '-1')
    expect(section.className).toMatch(/\bring_none\b/)
    view.unmount()
    renderPage({ jobs: [testJobs[0]!] })
    expect(within(heroOf()).getByRole('link', { name: 'See 1 open role' })).toHaveAttribute(
      'href',
      '#open-roles',
    )
    expect(count()).toBe('1 open role')
  })

  it('names the three filters; the selects start on their first options, All teams and All locations', async () => {
    const { user } = renderPage()
    expect(screen.getByRole('search', { name: 'Search roles' })).toContainElement(search())
    expect(search()).toHaveAttribute('placeholder', 'Search roles')
    expect(teamSelect()).toHaveTextContent('All teams')
    expect(locationSelect()).toHaveTextContent('All locations')
    await user.click(teamSelect())
    const teams = await screen.findAllByRole('option')
    expect(teams.map((o) => o.textContent)).toEqual([
      'All teams',
      'Engineering',
      'Design',
      'Product',
      'Operations',
    ])
    expect(teams[0]).toHaveAttribute('aria-selected', 'true')
    await user.keyboard('{Escape}')
    await waitFor(() => expect(teamSelect()).toHaveFocus())
    await user.click(locationSelect())
    expect((await screen.findAllByRole('option')).map((o) => o.textContent)).toEqual([
      'All locations',
      'Europe',
      'Africa',
      'Asia-Pacific',
    ])
    await user.keyboard('{Escape}')
    await waitFor(() => expect(locationSelect()).toHaveFocus())
  })

  it('draws the selects’ labels, Team and Location, above them as a select’s default label', () => {
    const plain = defaultSelectClasses()
    renderPage()
    for (const [name, select] of [
      ['Team', teamSelect()],
      ['Location', locationSelect()],
    ] as const) {
      const labels = within(roles()).getAllByText(name, { selector: 'label' })
      expect(labels).toHaveLength(1)
      const label = labels[0]!
      expect(label.className).not.toMatch(/\bsr_true\b/)
      expect(select).toHaveAccessibleName(name)
      expect(label.compareDocumentPosition(select) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
      // The select's own root holds both, with the classes of a `SelectField` given no extra prop.
      expect(label.parentElement).toContainElement(select)
      expect(label.className).toBe(plain.label)
      expect(label.parentElement!.className).toBe(plain.root)
      expect(label.parentElement).not.toHaveClass(css({ flexDirection: 'column-reverse' }))
    }
    // No label is drawn hidden in the row.
    expect(roles().querySelector('label.sr_true')).toBeNull()
  })

  it('the count is the search box’s label line: directly before the search form, in the labels’ look', () => {
    renderPage()
    const line = searchForm().previousElementSibling
    expect(line).not.toBeNull()
    expect(line).toContainElement(countLine())
    expect(countLine()).toHaveTextContent(/^8 open roles$/)
    // The house label look (Park's select label): `sm`, medium weight, `fg.default`.
    expect(countLine()).toHaveClass(
      css({ textStyle: 'sm', fontWeight: 'medium', color: 'fg.default' }),
    )
    expect(countLine()!.className).not.toMatch(/\bc_fg\.muted\b/)
    // The search column holds the search form and its line, nothing else.
    expect(searchForm().parentElement!.children).toHaveLength(2)
  })

  it('groups the roles under their teams in the teams’ order, each with its count', () => {
    const view = renderPage({ teams: [...testTeams, { id: 'legal', label: 'Legal' }] })
    // Legal has no roles: no group.
    expect(groups()).toEqual([
      'Engineering 3 roles',
      'Design 2 roles',
      'Product 2 roles',
      'Operations 1 role',
    ])
    expect(rowTitles()).toEqual(testJobs.map((job) => job.title))
    view.unmount()
    renderPage({ teams: [...testTeams].reverse() })
    expect(groups()).toEqual([
      'Operations 1 role',
      'Product 2 roles',
      'Design 2 roles',
      'Engineering 3 roles',
    ])
    expect(rowTitles()).toEqual([
      'People Operations Lead',
      'Technical Writer',
      'Product Manager',
      'Product Designer',
      'Brand Designer',
      'Senior Platform Engineer',
      'Staff Engineer, Deploy Pipeline',
      'Site Reliability Engineer',
    ])
  })

  it('leaves out a role whose team names no team, from the groups and the counts', () => {
    const stray: CareersJob = { ...testJobs[0]!, slug: 'stray', title: 'Stray Role', team: 'x' }
    renderPage({ jobs: [stray, ...testJobs] })
    expect(rowTitles()).not.toContain('Stray Role')
    expect(count()).toBe('8 open roles')
    expect(within(heroOf()).getByRole('link', { name: 'See 8 open roles' })).toBeInTheDocument()
  })

  it('a role’s row is one link, named by its title, through the chrome’s link component', () => {
    renderPage({ chrome: { ...testChrome, linkComponent: HostAnchor } })
    const link = within(roles()).getByRole('link', { name: 'Senior Platform Engineer' })
    expect(link).toHaveAttribute('href', '/careers/senior-platform-engineer')
    expect(link).toHaveAttribute('data-host', 'yes')
    expect(link).toHaveTextContent(/^Senior Platform Engineer$/)
    const row = link.closest('li')!
    expect(within(row).getAllByRole('link')).toHaveLength(1)
    // The line and the pay band are text in the row, after the title.
    const line = within(row).getByText('Remote, Europe · Full-time')
    expect(link.compareDocumentPosition(line) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    const pay = within(row).getAllByText('€95k to €120k')
    // One copy under the line (hidden from md), one at the row's end (hidden below md).
    expect(pay).toHaveLength(2)
    expect(pay[0]!.className).toMatch(/(^|\s)md:d_none(\s|$)/)
    expect(pay[1]!.className).toMatch(/(^|\s)mdDown:d_none(\s|$)/)
    pay.forEach((copy) => {
      expect(link.compareDocumentPosition(copy) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    })
  })

  it('a role without a pay band shows none', () => {
    renderPage()
    const row = within(roles()).getByRole('link', { name: 'Brand Designer' }).closest('li')!
    expect(within(row).getByText('Remote, Africa · Contract')).toBeInTheDocument()
    expect(row).not.toHaveTextContent('€')
  })

  it('counts the roles, then the shown of the total once a filter is set; teams without a match go', async () => {
    const { user } = renderPage()
    expect(count()).toBe('8 open roles')
    await choose(user, teamSelect(), 'Engineering')
    expect(teamSelect()).toHaveTextContent('Engineering')
    expect(count()).toBe('3 of 8 roles')
    expect(groups()).toEqual(['Engineering 3 roles'])
    await choose(user, locationSelect(), 'Europe')
    expect(count()).toBe('2 of 8 roles')
    expect(groups()).toEqual(['Engineering 2 roles'])
    expect(rowTitles()).toEqual(['Senior Platform Engineer', 'Staff Engineer, Deploy Pipeline'])
  })

  it('announces the count through one hidden status; the visible count is not a live region', async () => {
    const { user } = renderPage()
    const statuses = screen.getAllByRole('status')
    expect(statuses).toHaveLength(1)
    expect(roles()).toContainElement(statuses[0]!)
    expect(statuses[0]).toHaveTextContent(/^8 open roles$/)
    expect(statuses[0]!.className).toMatch(/\bsr_true\b/)
    const visible = countLine()!
    expect(visible.closest('[role="status"], [aria-live], [role="alert"]')).toBeNull()
    await choose(user, teamSelect(), 'Design')
    expect(screen.getByRole('status')).toHaveTextContent(/^2 of 8 roles$/)
    expect(count()).toBe('2 of 8 roles')
  })

  it('Clear filters shows with a filter set, resets all three once and puts focus in the search box', async () => {
    const onFiltersChange = vi.fn()
    const { user } = renderPage({ onFiltersChange })
    expect(clearButtons()).toHaveLength(0)
    await choose(user, teamSelect(), 'Engineering')
    await choose(user, locationSelect(), 'Europe')
    await user.type(search(), 'staff{Enter}')
    expect(count()).toBe('1 of 8 roles')
    const [clear, ...more] = clearButtons()
    expect(more).toHaveLength(0)
    // It sits on the count's line, the one directly before the search form, after the count.
    expect(countLine()!.parentElement).toContainElement(clear!)
    expect(searchForm().previousElementSibling).toBe(countLine()!.parentElement)
    expect(
      countLine()!.compareDocumentPosition(clear!) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy()
    onFiltersChange.mockClear()
    await user.click(clear!)
    expect(onFiltersChange).toHaveBeenCalledTimes(1)
    expect(onFiltersChange).toHaveBeenCalledWith(none)
    expect(count()).toBe('8 open roles')
    expect(search()).toHaveValue('')
    expect(search()).toHaveFocus()
    expect(teamSelect()).toHaveTextContent('All teams')
    expect(locationSelect()).toHaveTextContent('All locations')
    expect(groups()).toHaveLength(4)
    expect(clearButtons()).toHaveLength(0)
  })

  it('the search box’s own clear empties it, keeps focus there and leaves the selects', async () => {
    const onFiltersChange = vi.fn()
    const { user } = renderPage({
      defaultFilters: { q: 'writer', team: 'product' },
      onFiltersChange,
    })
    expect(search()).toHaveValue('writer')
    expect(count()).toBe('1 of 8 roles')
    await user.click(screen.getByRole('button', { name: 'Clear search' }))
    expect(search()).toHaveValue('')
    expect(search()).toHaveFocus()
    expect(teamSelect()).toHaveTextContent('Product')
    expect(count()).toBe('2 of 8 roles')
    expect(onFiltersChange).toHaveBeenCalledTimes(1)
    expect(onFiltersChange).toHaveBeenCalledWith({ q: '', team: 'product', location: '' })
  })

  it('nothing matches: the dashed box offers the one Clear filters, and the count’s line has none', async () => {
    const onFiltersChange = vi.fn()
    const { user } = renderPage({
      defaultFilters: { q: 'sales', location: 'africa' },
      onFiltersChange,
    })
    expect(count()).toBe('0 of 8 roles')
    expect(groups()).toEqual([])
    expect(rowTitles()).toEqual([])
    const title = within(roles()).getByText('No open roles match')
    expect(
      within(roles()).getByText('Try another search, or clear the filters to see every open role.'),
    ).toBeInTheDocument()
    const [clear, ...more] = clearButtons()
    expect(more).toHaveLength(0)
    expect(title.parentElement).toContainElement(clear!)
    // The count stays on its line above the search box, without a Clear filters of its own.
    expect(searchForm().previousElementSibling).toBe(countLine()!.parentElement)
    expect(countLine()!.parentElement).not.toContainElement(clear!)
    expect(within(countLine()!.parentElement!).queryAllByRole('button')).toHaveLength(0)
    await user.click(clear!)
    expect(onFiltersChange).toHaveBeenCalledTimes(1)
    expect(onFiltersChange).toHaveBeenCalledWith(none)
    expect(count()).toBe('8 open roles')
    expect(search()).toHaveFocus()
    expect(within(roles()).queryByText('No open roles match')).not.toBeInTheDocument()
    expect(groups()).toHaveLength(4)
  })

  it('draws the dashed box in the inputs’ border colour, as the playback does, not the dividers’', () => {
    renderPage({ defaultFilters: { q: 'sales' } })
    const box = within(roles()).getByText('No open roles match').parentElement!
    expect(box).toHaveClass(css({ borderStyle: 'dashed', borderColor: 'gray.outline.border' }))
    expect(box).not.toHaveClass(css({ borderColor: 'border' }))
  })

  it('with no roles at all: no hero link, no filters, no count, and the section says so', () => {
    renderPage({ jobs: [] })
    expect(within(heroOf()).queryAllByRole('link')).toHaveLength(0)
    expect(screen.queryByRole('search')).not.toBeInTheDocument()
    expect(screen.queryByRole('combobox')).not.toBeInTheDocument()
    expect(within(roles()).queryByText('Team', { selector: 'label' })).toBeNull()
    expect(within(roles()).queryByText('Location', { selector: 'label' })).toBeNull()
    expect(count()).toBeNull()
    expect(clearButtons()).toHaveLength(0)
    expect(within(roles()).getByText('There are no open roles right now.')).toBeInTheDocument()
    expect(screen.getByRole('status')).toHaveTextContent(/^$/)
    // The closing band still offers to write in.
    expect(outline()).toEqual(fullOutline)
    expect(screen.getByRole('link', { name: 'Write to us' })).toBeInTheDocument()
  })

  it('uncontrolled: starts from defaultFilters and keeps its own, reporting each change', async () => {
    const onFiltersChange = vi.fn()
    const { user } = renderPage({ defaultFilters: { team: 'engineering' }, onFiltersChange })
    expect(teamSelect()).toHaveTextContent('Engineering')
    expect(count()).toBe('3 of 8 roles')
    expect(onFiltersChange).not.toHaveBeenCalled()
    await choose(user, locationSelect(), 'Europe')
    expect(onFiltersChange).toHaveBeenLastCalledWith({
      q: '',
      team: 'engineering',
      location: 'europe',
    })
    expect(count()).toBe('2 of 8 roles')
    await choose(user, teamSelect(), 'All teams')
    expect(onFiltersChange).toHaveBeenLastCalledWith({ q: '', team: '', location: 'europe' })
    expect(onFiltersChange).toHaveBeenCalledTimes(2)
    expect(teamSelect()).toHaveTextContent('All teams')
    expect(count()).toBe('6 of 8 roles')
  })

  it('controlled: shows the given filters, reports a change, and shows it once the prop does', async () => {
    const onFiltersChange = vi.fn()
    const filters = { q: 'engineer', team: 'engineering', location: '' }
    const { user, rerender } = renderPage({ filters, onFiltersChange })
    expect(search()).toHaveValue('engineer')
    expect(teamSelect()).toHaveTextContent('Engineering')
    expect(locationSelect()).toHaveTextContent('All locations')
    expect(count()).toBe('3 of 8 roles')
    await choose(user, locationSelect(), 'Europe')
    expect(onFiltersChange).toHaveBeenCalledTimes(1)
    expect(onFiltersChange).toHaveBeenCalledWith({ ...filters, location: 'europe' })
    expect(locationSelect()).toHaveTextContent('All locations')
    expect(count()).toBe('3 of 8 roles')
    rerender({ filters: { ...filters, location: 'europe' } })
    expect(locationSelect()).toHaveTextContent('Europe')
    expect(count()).toBe('2 of 8 roles')
    // A search the host sets is written into the box.
    rerender({ filters: { q: 'writer', team: '', location: '' } })
    expect(search()).toHaveValue('writer')
    expect(teamSelect()).toHaveTextContent('All teams')
    expect(count()).toBe('1 of 8 roles')
  })

  it('controlled: a search commit carries the team last chosen or received', async () => {
    const onFiltersChange = vi.fn()
    const { user, rerender } = renderPage({ filters: none, onFiltersChange })
    await choose(user, teamSelect(), 'Engineering')
    expect(onFiltersChange).toHaveBeenLastCalledWith({ ...none, team: 'engineering' })
    // The host has not echoed the team; typing re-renders the page meanwhile.
    await user.type(search(), 'staff')
    await waitFor(() => expect(onFiltersChange).toHaveBeenCalledTimes(2))
    expect(onFiltersChange).toHaveBeenLastCalledWith({ ...none, q: 'staff', team: 'engineering' })
    // A team the host sets is what the next search carries.
    rerender({ filters: { q: 'staff', team: 'design', location: '' } })
    await user.type(search(), 'x')
    await waitFor(() => expect(onFiltersChange).toHaveBeenCalledTimes(3))
    expect(onFiltersChange).toHaveBeenLastCalledWith({ q: 'staffx', team: 'design', location: '' })
  })

  it('controlled: Clear filters reports the reset once and waits for the prop', async () => {
    const onFiltersChange = vi.fn()
    const { user } = renderPage({
      filters: { q: 'writer', team: 'product', location: 'europe' },
      onFiltersChange,
    })
    await user.click(clearButtons()[0]!)
    expect(onFiltersChange).toHaveBeenCalledTimes(1)
    expect(onFiltersChange).toHaveBeenCalledWith(none)
    expect(search()).toHaveFocus()
    expect(teamSelect()).toHaveTextContent('Product')
    expect(count()).toBe('1 of 8 roles')
  })

  it.each(['defaultFilters', 'filters'] as const)(
    'an id in %s that names no team or location reads as all',
    async (prop) => {
      const onFiltersChange = vi.fn()
      const { user } = renderPage({
        [prop]: { q: '', team: 'sales', location: 'mars' },
        onFiltersChange,
      })
      expect(teamSelect()).toHaveTextContent('All teams')
      expect(locationSelect()).toHaveTextContent('All locations')
      expect(count()).toBe('8 open roles')
      expect(clearButtons()).toHaveLength(0)
      // A change reports the filters as shown: the unknown ids as "all".
      await choose(user, locationSelect(), 'Africa')
      expect(onFiltersChange).toHaveBeenCalledWith({ q: '', team: '', location: 'africa' })
    },
  )

  it('the closing band’s action: a site path through the link component, an address as a plain anchor', () => {
    const chrome = { ...testChrome, linkComponent: HostAnchor }
    const view = renderPage({ chrome })
    const write = screen.getByRole('link', { name: 'Write to us' })
    expect(write).toHaveAttribute('href', '/contact/side-by-side?topic=other')
    expect(write).toHaveAttribute('data-host', 'yes')
    view.unmount()
    const content: CareersContent = {
      ...testContent,
      closing: {
        title: "Don't see your role?",
        action: { label: 'Write to us', href: 'mailto:careers@kemo.example' },
      },
    }
    renderPage({ chrome, content })
    const mail = screen.getByRole('link', { name: 'Write to us' })
    expect(mail).toHaveAttribute('href', 'mailto:careers@kemo.example')
    expect(mail).not.toHaveAttribute('data-host')
  })

  it('a label can be overridden alone, and the status speaks the same words', () => {
    renderPage({ labels: { count: (n) => `${n} jobs open` } })
    expect(within(roles()).getAllByText('8 jobs open')).toHaveLength(2)
    expect(screen.getByRole('status')).toHaveTextContent(/^8 jobs open$/)
    expect(screen.getByRole('link', { name: careersLabels.heroAction(8) })).toBeInTheDocument()
  })
})

describe('CareersPage search timing', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())

  /**
   * Types into the focused box one key at a time, each key added to what the box holds at that
   * moment, so a rewrite of the box shows. Not user-event: Testing Library's async wrapper waits on
   * a real `setTimeout` after each call, which fake timers never fire.
   */
  function typeInto(input: HTMLElement, text: string) {
    act(() => input.focus())
    for (const key of text) {
      fireEvent.change(input, { target: { value: (input as HTMLInputElement).value + key } })
    }
  }

  it('typing narrows the list 300 ms after the last key, and the box keeps focus', () => {
    const onFiltersChange = vi.fn()
    renderPage({ onFiltersChange })
    typeInto(search(), 'writer')
    expect(search()).toHaveValue('writer')
    expect(count()).toBe('8 open roles')
    act(() => void vi.advanceTimersByTime(299))
    expect(count()).toBe('8 open roles')
    expect(onFiltersChange).not.toHaveBeenCalled()
    act(() => void vi.advanceTimersByTime(1))
    expect(count()).toBe('1 of 8 roles')
    expect(groups()).toEqual(['Product 1 role'])
    expect(search()).toHaveFocus()
    expect(search()).toHaveValue('writer')
    expect(onFiltersChange).toHaveBeenCalledTimes(1)
    expect(onFiltersChange).toHaveBeenCalledWith({ q: 'writer', team: '', location: '' })
  })

  it('controlled: the typed text stays local, is reported after the delay, and filters once the prop follows', () => {
    const onFiltersChange = vi.fn()
    const { rerender } = renderPage({ filters: none, onFiltersChange })
    typeInto(search(), 'writer')
    act(() => void vi.advanceTimersByTime(300))
    expect(onFiltersChange).toHaveBeenCalledTimes(1)
    expect(onFiltersChange).toHaveBeenCalledWith({ q: 'writer', team: '', location: '' })
    expect(search()).toHaveValue('writer')
    expect(count()).toBe('8 open roles')
    rerender({ filters: { ...none, q: 'writer' } })
    expect(count()).toBe('1 of 8 roles')
    expect(search()).toHaveValue('writer')
    expect(search()).toHaveFocus()
  })

  it('a commit that does not change the search reports nothing', () => {
    const onFiltersChange = vi.fn()
    renderPage({ defaultFilters: { q: 'writer' }, onFiltersChange })
    typeInto(search(), ' ')
    act(() => void vi.advanceTimersByTime(300))
    expect(search()).toHaveValue('writer ')
    expect(onFiltersChange).not.toHaveBeenCalled()
  })

  it('Clear filters drops a search still waiting to commit', () => {
    const onFiltersChange = vi.fn()
    renderPage({ defaultFilters: { team: 'design' }, onFiltersChange })
    typeInto(search(), 'brand')
    fireEvent.click(clearButtons()[0]!)
    expect(onFiltersChange).toHaveBeenCalledTimes(1)
    expect(onFiltersChange).toHaveBeenCalledWith(none)
    act(() => void vi.advanceTimersByTime(1000))
    expect(onFiltersChange).toHaveBeenCalledTimes(1)
    expect(search()).toHaveValue('')
    expect(count()).toBe('8 open roles')
  })

  it('controlled: a late echo of a committed search keeps what was typed since', () => {
    const onFiltersChange = vi.fn()
    const { rerender } = renderPage({ filters: none, onFiltersChange })
    typeInto(search(), 'writ')
    act(() => void vi.advanceTimersByTime(300))
    expect(onFiltersChange).toHaveBeenLastCalledWith({ ...none, q: 'writ' })
    // The visitor types on before the host's echo arrives.
    typeInto(search(), 'e')
    rerender({ filters: { ...none, q: 'writ' } })
    expect(search()).toHaveValue('write')
    expect(count()).toBe('1 of 8 roles')
    act(() => void vi.advanceTimersByTime(300))
    expect(onFiltersChange).toHaveBeenCalledTimes(2)
    expect(onFiltersChange).toHaveBeenLastCalledWith({ ...none, q: 'write' })
    expect(search()).toHaveValue('write')
    expect(search()).toHaveFocus()
  })

  it('controlled: a step back to an earlier search is followed, and a key pending then is dropped', () => {
    const onFiltersChange = vi.fn()
    const { rerender } = renderPage({ filters: none, onFiltersChange })
    typeInto(search(), 'writer')
    act(() => void vi.advanceTimersByTime(300))
    rerender({ filters: { ...none, q: 'writer' } })
    fireEvent.change(search(), { target: { value: 'designer' } })
    act(() => void vi.advanceTimersByTime(300))
    rerender({ filters: { ...none, q: 'designer' } })
    expect(count()).toBe('2 of 8 roles')
    typeInto(search(), 's')
    // The host steps back to the first search (a back navigation, a link).
    rerender({ filters: { ...none, q: 'writer' } })
    expect(search()).toHaveValue('writer')
    expect(count()).toBe('1 of 8 roles')
    act(() => void vi.advanceTimersByTime(1000))
    expect(onFiltersChange).toHaveBeenCalledTimes(2)
    expect(search()).toHaveValue('writer')
  })

  it('controlled: an outside search replaces what was typed and its pending report is dropped', () => {
    const onFiltersChange = vi.fn()
    const { rerender } = renderPage({ filters: none, onFiltersChange })
    typeInto(search(), 'wri')
    act(() => void vi.advanceTimersByTime(200))
    rerender({ filters: { ...none, q: 'sales' } })
    expect(search()).toHaveValue('sales')
    act(() => void vi.advanceTimersByTime(1000))
    expect(onFiltersChange).not.toHaveBeenCalled()
    expect(search()).toHaveValue('sales')
    expect(count()).toBe('0 of 8 roles')
  })

  it('uncontrolled: a key typed while a search commits is kept', () => {
    const onFiltersChange = vi.fn((filters: CareersFilters) => {
      // A key lands after the commit's timer has fired and before React renders its result.
      if (filters.q === 'writ') fireEvent.change(search(), { target: { value: 'write' } })
    })
    renderPage({ onFiltersChange })
    typeInto(search(), 'writ')
    act(() => void vi.advanceTimersByTime(300))
    expect(search()).toHaveValue('write')
    act(() => void vi.advanceTimersByTime(300))
    expect(onFiltersChange).toHaveBeenCalledTimes(2)
    expect(onFiltersChange).toHaveBeenLastCalledWith({ ...none, q: 'write' })
    expect(search()).toHaveValue('write')
    expect(count()).toBe('1 of 8 roles')
  })

  it('a commit that removes a focused Clear filters puts focus in the search box', () => {
    renderPage({ defaultFilters: { q: 'writer' } })
    act(() => search().focus())
    fireEvent.change(search(), { target: { value: '' } })
    const [clear] = clearButtons()
    act(() => clear!.focus())
    act(() => void vi.advanceTimersByTime(300))
    expect(count()).toBe('8 open roles')
    expect(clearButtons()).toHaveLength(0)
    expect(search()).toHaveFocus()
  })

  it('a commit that swaps the count’s Clear filters for the box’s puts focus in the search box', () => {
    renderPage({ defaultFilters: { team: 'design' } })
    typeInto(search(), 'sales')
    const [inRow] = clearButtons()
    act(() => inRow!.focus())
    act(() => void vi.advanceTimersByTime(300))
    expect(count()).toBe('0 of 8 roles')
    expect(clearButtons()).toHaveLength(1)
    expect(clearButtons()[0]).not.toBe(inRow)
    expect(search()).toHaveFocus()
  })

  it('a focused Clear filters that a commit keeps keeps focus', () => {
    renderPage({ defaultFilters: { team: 'design' } })
    typeInto(search(), 'brand')
    const [clear] = clearButtons()
    act(() => clear!.focus())
    act(() => void vi.advanceTimersByTime(300))
    expect(count()).toBe('1 of 8 roles')
    expect(clearButtons()).toEqual([clear])
    expect(clear).toHaveFocus()
  })
})
