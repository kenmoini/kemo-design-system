import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { ComponentProps } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { CareersJobPage } from './careers-job-page'
import { applyFocusTarget } from './parts'
import { testApply, testChrome, testContact, testJobs, testTeams } from './test-content'
import type { CareersJob, CareersJobPageProps } from './types'

type User = ReturnType<typeof userEvent.setup>

/** The Senior Platform Engineer (pay band and posted date given), with a text of two sections. */
const job: CareersJob = {
  ...testJobs[0]!,
  body: [
    { type: 'heading', level: 2, text: 'The role' },
    { type: 'paragraph', content: 'You will own the control plane.' },
    { type: 'heading', level: 2, text: 'What you will do' },
    { type: 'list', items: ['Design and run the scheduler and its queues.'] },
  ],
}
const engineering = testTeams[0]!

function HostAnchor({ href, ...rest }: ComponentProps<'a'> & { href: string }) {
  return <a data-host="yes" href={href} {...rest} />
}

/** Renders the page through the host's link component; `onSubmit` resolves unless given. */
function renderPage(props: Partial<CareersJobPageProps> = {}) {
  const onSubmit = vi.fn<CareersJobPageProps['onSubmit']>().mockResolvedValue(undefined)
  const user = userEvent.setup()
  const view = render(
    <CareersJobPage
      chrome={{ ...testChrome, linkComponent: HostAnchor }}
      job={job}
      team={engineering}
      careersHref="/careers"
      contact={testContact}
      apply={testApply}
      onSubmit={onSubmit}
      {...props}
    />,
  )
  return { user, onSubmit, ...view }
}

const summary = (name = 'About this role') => screen.getByRole('complementary', { name })
const applyButton = (name = 'Apply for this role') => within(summary()).getByRole('link', { name })
const applyCard = () => document.getElementById('apply')!
const nameBox = (name = 'Full name') => screen.getByRole('textbox', { name })
const terms = () =>
  within(summary())
    .queryAllByRole('term')
    .map((t) => t.textContent)
const definitions = () =>
  within(summary())
    .queryAllByRole('definition')
    .map((d) => d.textContent)
/** The tags: the list in the heading block, after the `h1`. */
const tags = () => {
  const block = screen.getByRole('heading', { level: 1 }).parentElement!
  return within(block)
    .getAllByRole('listitem')
    .map((item) => item.textContent)
}
/** The page's headings in document order, as `level: text`. */
const outline = () =>
  [...document.querySelectorAll('h1, h2, h3, h4, h5, h6')].map(
    (h) => `${h.tagName.toLowerCase()}: ${h.textContent}`,
  )

const precedes = (a: Element, b: Element) =>
  (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0

/** Fills the form's required fields and chooses a CV, as an applicant would. */
async function fill(user: User) {
  await user.type(nameBox(), 'Priya Raman')
  await user.type(screen.getByRole('textbox', { name: 'Email' }), 'priya@northwind.example')
  await user.type(screen.getByRole('textbox', { name: 'Where are you based?' }), 'Lisbon')
  const file = new File(['%PDF-1.7'], 'priya-raman-cv.pdf', { type: 'application/pdf' })
  await user.upload(document.querySelector<HTMLInputElement>('input[type="file"]')!, file)
  return file
}

/** Sends the filled form and waits for the confirmation, whose heading takes focus. */
async function send(user: User) {
  await user.click(screen.getByRole('button', { name: 'Send application' }))
  const heading = await screen.findByRole('heading', { level: 2, name: 'Application sent' })
  await waitFor(() => expect(heading).toHaveFocus())
  return heading
}

describe('CareersJobPage heading and outline', () => {
  it('has one h1, the title; the text’s sections and the apply form are h2s, in that order', () => {
    renderPage()
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1)
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(job.title)
    expect(outline()).toEqual([
      `h1: ${job.title}`,
      'h2: The role',
      'h2: What you will do',
      `h2: ${testApply.title}`,
    ])
  })

  it('pins the bar', () => {
    renderPage()
    expect(screen.getByRole('banner')).toHaveAttribute('data-header', 'sticky')
  })

  it('leads back through the crumbs, the title as the current page', () => {
    renderPage()
    const crumbs = screen.getByRole('navigation', { name: 'Breadcrumb' })
    const back = within(crumbs).getByRole('link', { name: 'Careers' })
    expect(back).toHaveAttribute('href', '/careers')
    expect(back).toHaveAttribute('data-host', 'yes')
    expect(within(crumbs).getAllByRole('link')).toHaveLength(1)
    expect(within(crumbs).getByText(job.title)).toHaveAttribute('aria-current', 'page')
    expect(precedes(crumbs, screen.getByRole('heading', { level: 1 }))).toBe(true)
  })

  it('names the first crumb with careersLabel', () => {
    renderPage({ careersLabel: 'Jobs' })
    const crumbs = screen.getByRole('navigation', { name: 'Breadcrumb' })
    expect(within(crumbs).getByRole('link', { name: 'Jobs' })).toHaveAttribute('href', '/careers')
  })

  it('draws the team as the eyebrow over the title', () => {
    renderPage()
    const title = screen.getByRole('heading', { level: 1 })
    expect(title.previousElementSibling).toHaveTextContent(/^Engineering$/)
    expect(title.previousElementSibling?.tagName).toBe('P')
  })

  it('tags the location, the type and the pay band, as a list after the title', () => {
    renderPage()
    expect(tags()).toEqual(['Remote, Europe', 'Full-time', '€95k to €120k'])
  })

  it('draws no pay tag without a pay band', () => {
    renderPage({ job: { ...job, pay: undefined } })
    expect(tags()).toEqual(['Remote, Europe', 'Full-time'])
  })
})

describe('CareersJobPage summary card', () => {
  it('is an aside named "About this role": the button, every fact given, then the contact line', () => {
    renderPage()
    const card = summary()
    expect(card.tagName).toBe('ASIDE')
    expect(terms()).toEqual(['Team', 'Location', 'Type', 'Pay band', 'Posted'])
    expect(definitions()).toEqual([
      'Engineering',
      'Remote, Europe',
      'Full-time',
      '€95k to €120k',
      '2 December 2026',
    ])
    const button = applyButton()
    expect(button).toHaveClass('button--variant_solid')
    expect(precedes(button, within(card).getAllByRole('term')[0]!)).toBe(true)

    const line = within(card).getByText(/^Questions\?/)
    const address = within(card).getByRole('link', { name: testContact.label })
    expect(line).toContainElement(address)
    expect(address).toHaveAttribute('href', testContact.href)
    // A `mailto:` address is a plain anchor, not the host's link component.
    expect(address).not.toHaveAttribute('data-host')
    expect(precedes(within(card).getAllByRole('definition').at(-1)!, line)).toBe(true)
  })

  it('leaves out the pay band, the posted date and the contact line when the host gives none', () => {
    renderPage({ job: { ...job, pay: undefined, posted: undefined }, contact: undefined })
    expect(terms()).toEqual(['Team', 'Location', 'Type'])
    expect(definitions()).toEqual(['Engineering', 'Remote, Europe', 'Full-time'])
    expect(within(summary()).queryByText(/Questions\?/)).not.toBeInTheDocument()
    expect(within(summary()).getAllByRole('link')).toEqual([applyButton()])
  })

  it('a site path in the contact line goes through the host’s link component', () => {
    renderPage({ contact: { label: 'Write to us', href: '/contact/side-by-side?topic=other' } })
    const address = within(summary()).getByRole('link', { name: 'Write to us' })
    expect(address).toHaveAttribute('href', '/contact/side-by-side?topic=other')
    expect(address).toHaveAttribute('data-host', 'yes')
  })

  it('comes before the text in the DOM, and the apply card after the text', () => {
    renderPage()
    const firstSection = screen.getByRole('heading', { level: 2, name: 'The role' })
    expect(precedes(summary(), firstSection)).toBe(true)
    expect(summary()).not.toContainElement(firstSection)
    expect(precedes(firstSection, applyCard())).toBe(true)
    expect(summary()).not.toContainElement(applyCard())
  })
})

describe('CareersJobPage apply button', () => {
  // Chrome's part of following the link: the card is not focusable, so the jump to `#apply` clears
  // focus once the click's listeners have run. jsdom does not; this listener on the document (after
  // React's, on the root) stands in for it, so focus moved during the click would be lost here too.
  // A click with a modifier key opens the link elsewhere and leaves this page alone.
  const clearFocusOnJump = (event: MouseEvent) => {
    if (event.defaultPrevented) return
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
    if (!(event.target as Element).closest('a[href^="#"]')) return
    ;(document.activeElement as HTMLElement | null)?.blur()
  }
  beforeEach(() => document.addEventListener('click', clearFocusOnJump))
  afterEach(() => document.removeEventListener('click', clearFocusOnJump))

  /** Resolves after two animation frames: past the one the button's focus move waits for. */
  const twoFrames = () =>
    act(
      () =>
        new Promise<void>((resolve) =>
          requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
        ),
    )

  it('is a link to #apply, the card holding the form', () => {
    renderPage()
    expect(applyButton()).toHaveAttribute('href', '#apply')
    expect(applyCard()).toContainElement(screen.getByRole('form', { name: testApply.title }))
    expect(applyCard()).toContainElement(nameBox())
  })

  it('pressing it puts focus in Full name', async () => {
    const { user } = renderPage()
    await user.click(applyButton())
    await waitFor(() => expect(nameBox()).toHaveFocus())
  })

  it('pressing it from the keyboard puts focus in Full name', async () => {
    const { user } = renderPage()
    act(() => applyButton().focus())
    await user.keyboard('{Enter}')
    await waitFor(() => expect(nameBox()).toHaveFocus())
  })

  it('after a send, pressing it focuses the confirmation’s heading', async () => {
    const { user } = renderPage()
    await fill(user)
    const heading = await send(user)
    act(() => applyButton().focus())
    expect(heading).not.toHaveFocus()

    await user.click(applyButton())
    await waitFor(() => expect(heading).toHaveFocus())
    expect(applyCard()).toContainElement(heading)
  })

  it.each([
    ['meta', { metaKey: true }],
    ['ctrl', { ctrlKey: true }],
    ['shift', { shiftKey: true }],
    ['alt', { altKey: true }],
  ])('a click with the %s key leaves focus where it was', async (_key, modifier) => {
    renderPage()
    act(() => applyButton().focus())
    fireEvent.click(applyButton(), modifier)
    await twoFrames()
    expect(applyButton()).toHaveFocus()
    expect(nameBox()).not.toHaveFocus()
  })

  describe('the frame the focus move waits for', () => {
    // Frames are held, never run, so a test sees which are still waiting.
    let waiting: Map<number, FrameRequestCallback>
    beforeEach(() => {
      waiting = new Map()
      let next = 0
      vi.spyOn(window, 'requestAnimationFrame').mockImplementation((callback) => {
        next += 1
        waiting.set(next, callback)
        return next
      })
      vi.spyOn(window, 'cancelAnimationFrame').mockImplementation((id) => {
        waiting.delete(id)
      })
    })
    afterEach(() => vi.restoreAllMocks())

    /** Presses the button; returns the frame that press asked for. */
    const press = () => {
      const before = new Set(waiting.keys())
      fireEvent.click(applyButton())
      const asked = [...waiting.keys()].filter((id) => !before.has(id))
      expect(asked).toHaveLength(1)
      return asked[0]!
    }

    it('is cancelled when the page unmounts first', () => {
      const { unmount } = renderPage()
      const frame = press()
      unmount()
      expect(waiting.has(frame)).toBe(false)
    })

    it('is cancelled by a second press before it runs, which asks for its own', () => {
      renderPage()
      const first = press()
      const second = press()
      expect(waiting.has(first)).toBe(false)
      expect(waiting.has(second)).toBe(true)
      // The one left focuses Full name, once.
      act(() => waiting.get(second)!(0))
      expect(nameBox()).toHaveFocus()
    })
  })
})

describe('applyFocusTarget', () => {
  /** A card from markup, as the page's apply card holds it. */
  const card = (html: string) => {
    const element = document.createElement('div')
    element.innerHTML = html
    return element
  }

  it('is the form’s first input that is neither a file input nor disabled', () => {
    const target = applyFocusTarget(
      card(`<form>
        <input type="file" name="cv" />
        <input name="off" disabled />
        <fieldset disabled><input name="inside" /></fieldset>
        <input name="name" />
        <input name="email" />
      </form>`),
    )
    expect(target).toHaveAttribute('name', 'name')
  })

  it('is the confirmation’s heading once the form has gone', () => {
    const target = applyFocusTarget(
      card(`<h2>Not focusable</h2><h2 tabindex="-1">Application sent</h2>`),
    )
    expect(target).toHaveTextContent('Application sent')
  })

  it('is the heading, not a file input, when a form holds nothing else to focus', () => {
    const target = applyFocusTarget(
      card(`<form><input type="file" /></form><h2 tabindex="-1">Application sent</h2>`),
    )
    expect(target?.tagName).toBe('H2')
  })

  it('is nothing in a card with neither', () => {
    expect(applyFocusTarget(card('<p>Closed</p>'))).toBeNull()
  })
})

describe('CareersJobPage apply card', () => {
  it('hands the form the card’s words and the role, and the host’s submit', async () => {
    const { user, onSubmit } = renderPage()
    const card = within(applyCard())
    expect(card.getByRole('heading', { level: 2, name: testApply.title })).toBeInTheDocument()
    expect(card.getByText(testApply.description!)).toBeInTheDocument()
    expect(card.getByText(testApply.privacy as string)).toBeInTheDocument()

    const file = await fill(user)
    await send(user)
    expect(onSubmit).toHaveBeenCalledTimes(1)
    expect(onSubmit).toHaveBeenCalledWith({
      name: 'Priya Raman',
      email: 'priya@northwind.example',
      location: 'Lisbon',
      link: '',
      cv: file,
      note: '',
    })
    expect(card.getByRole('status')).toHaveTextContent(testApply.reply)
    const rows = card.getAllByRole('definition').map((d) => d.textContent)
    expect(rows).toEqual([job.title, 'priya-raman-cv.pdf'])
    const back = card.getByRole('link', { name: 'See all open roles' })
    expect(back).toHaveAttribute('href', '/careers')
    expect(back).toHaveAttribute('data-host', 'yes')
  })

  it('draws no text block for an empty body: the apply card is all the text column holds', () => {
    renderPage({ job: { ...job, body: [] } })
    expect(outline()).toEqual([`h1: ${job.title}`, `h2: ${testApply.title}`])
    expect(applyCard().previousElementSibling).toBeNull()
  })
})

describe('CareersJobPage labels', () => {
  it('takes the page’s words from labels and the form’s from applyLabels, apart', async () => {
    const { user } = renderPage({
      labels: {
        applyAction: 'Apply now',
        summary: 'At a glance',
        factPay: 'Salary',
        questions: 'Ask us:',
      },
      applyLabels: { name: 'Your name', send: 'Send it' },
    })
    expect(within(summary('At a glance')).getAllByRole('term')[3]).toHaveTextContent('Salary')
    expect(within(summary('At a glance')).getByText(/^Ask us:/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Send it' })).toBeInTheDocument()

    await user.click(within(summary('At a glance')).getByRole('link', { name: 'Apply now' }))
    await waitFor(() => expect(nameBox('Your name')).toHaveFocus())
  })
})
