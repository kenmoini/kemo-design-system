import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { ComponentProps } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { CareersApplyForm } from './careers-apply-form'
import { testApply } from './test-content'
import type { CareersApplyFormProps } from './types'

type User = ReturnType<typeof userEvent.setup>

const ROLE = 'Senior Platform Engineer'
const ROLES_HREF = '/careers'
const DOCX = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
const HINT = 'One PDF or Word file, up to 5 MB'
const FAILED =
  'We could not send your application. Nothing was lost: try again, or write to careers@kemo.example.'

/** Renders the form with the test card's words; `onSubmit` is a resolving mock unless given. */
function renderForm(props: Partial<CareersApplyFormProps> = {}) {
  const onSubmit = vi.fn<CareersApplyFormProps['onSubmit']>()
  const user = userEvent.setup()
  const view = render(
    <CareersApplyForm
      {...testApply}
      role={ROLE}
      rolesHref={ROLES_HREF}
      onSubmit={onSubmit}
      {...props}
    />,
  )
  return { user, onSubmit, ...view }
}

function HostAnchor({ href, ...rest }: ComponentProps<'a'> & { href: string }) {
  return <a data-host="yes" href={href} {...rest} />
}

const nameBox = () => screen.getByRole('textbox', { name: 'Full name' })
const emailBox = () => screen.getByRole('textbox', { name: 'Email' })
const whereBox = () => screen.getByRole('textbox', { name: 'Where are you based?' })
const linkBox = () => screen.getByRole('textbox', { name: 'Link (optional)' })
const noteBox = () => screen.getByRole('textbox', { name: 'Anything else? (optional)' })
/** The CV's drop zone: a button named by the field's label. */
const zone = () => screen.getByRole('button', { name: 'CV' })
const sendButton = () => screen.getByRole('button', { name: 'Send application' })
const theForm = () => screen.getByRole('form', { name: testApply.title })
const hiddenInput = () => document.querySelector<HTMLInputElement>('input[type="file"]')!

/** A CV of a kind and a size the test controls; the content stays a few bytes. */
function cvFile(name = 'priya-raman-cv.pdf', type = 'application/pdf', size?: number) {
  const file = new File(['%PDF-1.7'], name, { type })
  if (size !== undefined) Object.defineProperty(file, 'size', { value: size })
  return file
}

/** What the browser's file picker does when it closes, without the input's `accept` filter. */
async function pick(files: File[]) {
  await act(async () => {
    fireEvent.input(hiddenInput(), { target: { files } })
    await new Promise((resolve) => setTimeout(resolve, 0))
  })
}

async function fill(
  user: User,
  {
    name = 'Priya Raman',
    email = 'priya@northwind.example',
    where = 'Lisbon, Portugal',
    link = '',
    note = '',
    cv = cvFile() as File | null,
  } = {},
) {
  if (name) await user.type(nameBox(), name)
  if (email) await user.type(emailBox(), email)
  if (where) await user.type(whereBox(), where)
  if (link) await user.type(linkBox(), link)
  if (note) await user.type(noteBox(), note)
  if (cv) await user.upload(hiddenInput(), cv)
}

/** Replaces the note with `text` in one input event (typing 2,000 keys is slow). */
async function pasteNote(user: User, text: string) {
  await user.clear(noteBox())
  await user.click(noteBox())
  await user.paste(text)
}

/** A host callback that stays pending until the test settles it. */
function deferred() {
  let resolve!: () => void
  let reject!: (cause?: unknown) => void
  const promise = new Promise<void>((res, rej) => {
    resolve = res
    reject = rej
  })
  return { promise, resolve, reject }
}

/** The failure alert: a group named by its own message, not a `role="alert"`, holding no field. */
async function findAlert(message: string) {
  const alert = await screen.findByRole('group', { name: message })
  expect(alert).toHaveTextContent(message)
  expect(alert).not.toContainElement(nameBox())
  expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  return alert
}

/** The lines of the confirmation's status region (the heading, summary and link are outside it). */
function statusLines() {
  const status = screen.getByRole('status')
  expect(status).not.toContainElement(screen.getByRole('heading', { name: 'Application sent' }))
  expect(within(status).queryByRole('link')).not.toBeInTheDocument()
  expect(within(status).queryByRole('term')).not.toBeInTheDocument()
  return Array.from(status.children, (line) => line.textContent)
}

const precedes = (a: Element, b: Element) =>
  (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0

describe('CareersApplyForm heading', () => {
  it('draws the title as an h2 with the line under it, and the heading names the form', () => {
    renderForm()
    const heading = screen.getByRole('heading', { level: 2, name: testApply.title })
    const line = screen.getByText(testApply.description!)
    const form = theForm()
    expect(form.tagName).toBe('FORM')
    expect(form).toHaveAttribute('novalidate')
    expect(precedes(heading, line)).toBe(true)
    expect(precedes(line, nameBox())).toBe(true)
    expect(form).toContainElement(nameBox())
    expect(screen.getAllByRole('heading')).toHaveLength(1)
  })

  it('draws no line without a description', () => {
    renderForm({ description: undefined })
    expect(screen.getByRole('heading', { level: 2, name: testApply.title })).toBeInTheDocument()
    expect(screen.queryByText(testApply.description!)).not.toBeInTheDocument()
    expect(theForm()).toBeInTheDocument()
  })
})

describe('CareersApplyForm fields', () => {
  it('marks the four required fields and says the link and the note are optional', () => {
    renderForm()
    expect(nameBox()).toBeRequired()
    expect(emailBox()).toBeRequired()
    expect(whereBox()).toBeRequired()
    expect(linkBox()).not.toBeRequired()
    expect(noteBox()).not.toBeRequired()
    // The zone is a button, which takes no `aria-required`: its description starts with "Required".
    expect(zone()).toHaveAccessibleDescription(`Required ${HINT}`)
    expect(emailBox()).toHaveAttribute('type', 'email')
    expect(emailBox()).toHaveAttribute('placeholder', 'you@example.com')
    expect(whereBox()).toHaveAttribute('placeholder', 'City, country')
    expect(linkBox()).toHaveAttribute('placeholder', 'GitHub, LinkedIn or a portfolio')
    expect(noteBox()).toHaveAttribute('placeholder', 'Why this role, or what we should know')
    expect(sendButton()).toHaveClass('button--size_lg')
  })

  it('draws the link as a text input with the url keyboard, and takes a link without a scheme on Send', async () => {
    const { user, onSubmit } = renderForm()
    // Not a url input: the browser would find `github.com/priya` invalid and tell a screen reader so
    // ("invalid entry"), though the form takes it. `inputMode` brings the same phone keyboard.
    expect(linkBox()).not.toHaveAttribute('type', 'url')
    expect(linkBox()).toHaveAttribute('inputmode', 'url')
    expect(linkBox()).toHaveAttribute('autocapitalize', 'none')
    expect(linkBox()).toHaveAttribute('spellcheck', 'false')
    await fill(user, { link: 'github.com/priya' })
    await user.click(sendButton())
    await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1))
    expect(onSubmit.mock.calls[0]![0].link).toBe('https://github.com/priya')
  })

  it('draws the CV zone in the careers words, for one PDF or Word file', () => {
    renderForm()
    expect(screen.getByText('CV', { selector: 'label' })).toBeInTheDocument()
    expect(within(zone()).getByText('Drop your CV here or', { exact: false })).toHaveTextContent(
      'Drop your CV here or browse',
    )
    expect(within(zone()).getByText('Choose a file')).toBeInTheDocument()
    expect(within(zone()).getByText(HINT)).toBeInTheDocument()
    const accept = hiddenInput().getAttribute('accept')!.split(',')
    expect(accept).toEqual(
      expect.arrayContaining([
        'application/pdf',
        '.pdf',
        'application/msword',
        '.doc',
        DOCX,
        '.docx',
      ]),
    )
    expect(hiddenInput()).not.toHaveAttribute('multiple')
  })

  it.each([
    ['a PDF', 'priya-raman-cv.pdf', 'application/pdf'],
    ['a Word 97 file', 'priya-raman-cv.doc', 'application/msword'],
    ['a Word file', 'priya-raman-cv.docx', DOCX],
  ])('takes %s, shown in a row with Replace and remove', async (_, name, type) => {
    const { user } = renderForm()
    await user.upload(hiddenInput(), cvFile(name, type))
    expect(screen.getByText(name)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Replace' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: `Remove ${name}` })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'CV' })).not.toBeInTheDocument()
  })

  it('refuses another kind with the careers sentence, and keeps the zone', async () => {
    renderForm()
    await pick([cvFile('portfolio.zip', 'application/zip')])
    expect(screen.getByRole('status')).toHaveTextContent(
      'portfolio.zip was not added: use one PDF or Word file up to 5 MB.',
    )
    expect(zone()).toHaveAttribute('aria-invalid', 'true')
  })

  it('takes a CV of exactly 5 MB and refuses one a byte larger', async () => {
    const { unmount } = renderForm()
    await pick([cvFile('big-cv.pdf', 'application/pdf', 5 * 1024 * 1024 + 1)])
    expect(screen.getByRole('status')).toHaveTextContent(
      'big-cv.pdf was not added: use one PDF or Word file up to 5 MB.',
    )
    unmount()
    renderForm()
    await pick([cvFile('full-cv.pdf', 'application/pdf', 5 * 1024 * 1024)])
    expect(screen.getByText('full-cv.pdf')).toBeInTheDocument()
    expect(screen.getByRole('status')).toBeEmptyDOMElement()
  })

  it('refuses two files at once, naming how many', async () => {
    renderForm()
    await pick([cvFile('a.pdf'), cvFile('b.pdf')])
    expect(screen.getByRole('status')).toHaveTextContent(
      '2 files were not added: use one PDF or Word file up to 5 MB.',
    )
    expect(zone()).toBeInTheDocument()
  })
})

describe('CareersApplyForm validation', () => {
  it('validates nothing before the first Send', async () => {
    const { user } = renderForm()
    await user.type(emailBox(), 'priya@kemo')
    await user.type(linkBox(), 'not a link')
    await user.tab()
    await user.type(nameBox(), ' ')
    await user.clear(nameBox())
    await user.tab()
    expect(screen.queryByText('Enter a valid email address.')).not.toBeInTheDocument()
    expect(screen.queryByText(/Enter a web address/)).not.toBeInTheDocument()
    expect(screen.queryByText('Enter your name.')).not.toBeInTheDocument()
    for (const box of [nameBox(), emailBox(), linkBox()])
      expect(box).not.toHaveAttribute('aria-invalid')
    expect(zone()).not.toHaveAttribute('aria-invalid')
  })

  it('an empty Send shows the four required messages, each tied to its field, with focus on Full name', async () => {
    const { user, onSubmit } = renderForm()
    await user.click(sendButton())
    await waitFor(() => expect(nameBox()).toHaveFocus())
    expect(nameBox()).toHaveAccessibleDescription('Enter your name.')
    expect(emailBox()).toHaveAccessibleDescription('Enter a valid email address.')
    expect(whereBox()).toHaveAccessibleDescription('Say where you are based.')
    expect(zone()).toHaveAccessibleDescription(`Required Attach your CV. ${HINT}`)
    for (const box of [nameBox(), emailBox(), whereBox(), zone()])
      expect(box).toHaveAttribute('aria-invalid', 'true')
    expect(linkBox()).not.toHaveAttribute('aria-invalid')
    expect(noteBox()).not.toHaveAttribute('aria-invalid')
    expect(screen.queryByText(/Enter a web address/)).not.toBeInTheDocument()
    expect(onSubmit).not.toHaveBeenCalled()
  })

  it('with the three text fields filled and no file, moves focus to the zone', async () => {
    const { user, onSubmit } = renderForm()
    await fill(user, { cv: null })
    await user.click(sendButton())
    await waitFor(() => expect(zone()).toHaveFocus())
    expect(screen.getByRole('status')).toHaveTextContent('Attach your CV.')
    expect(onSubmit).not.toHaveBeenCalled()
  })

  it('focuses the drop zone, not the note, when both are in error: the first error on screen', async () => {
    const { user, onSubmit } = renderForm()
    await fill(user, { cv: null })
    await pasteNote(user, 'a'.repeat(2001))
    await user.click(sendButton())
    await waitFor(() => expect(zone()).toHaveFocus())
    expect(screen.getByRole('status')).toHaveTextContent('Attach your CV.')
    expect(noteBox()).toHaveAccessibleDescription(
      'Keep the note under 2,000 characters. 2,001 of 2,000',
    )
    expect(onSubmit).not.toHaveBeenCalled()
  })

  it('moves focus to the link when it is the only field in error, and says what it takes', async () => {
    const { user, onSubmit } = renderForm()
    await fill(user, { link: 'not a link' })
    await user.click(sendButton())
    await waitFor(() => expect(linkBox()).toHaveFocus())
    const invalid = document.querySelectorAll('[aria-invalid="true"]')
    expect(Array.from(invalid)).toEqual([linkBox()])
    expect(linkBox()).toHaveAccessibleDescription(
      'Enter a web address, such as https://github.com/you.',
    )
    expect(onSubmit).not.toHaveBeenCalled()
    await user.clear(linkBox())
    await user.type(linkBox(), 'github.com/priya')
    await waitFor(() => expect(linkBox()).not.toHaveAttribute('aria-invalid'))
  })

  it('clears each error as its field is fixed, the CV’s when a file is accepted', async () => {
    const { user } = renderForm()
    await user.click(sendButton())
    await screen.findByText('Enter your name.')

    await user.type(nameBox(), 'Priya')
    await waitFor(() => expect(screen.queryByText('Enter your name.')).not.toBeInTheDocument())
    expect(screen.getByText('Enter a valid email address.')).toBeInTheDocument()

    await user.type(emailBox(), 'priya@northwind.example')
    await waitFor(() =>
      expect(screen.queryByText('Enter a valid email address.')).not.toBeInTheDocument(),
    )
    await user.type(whereBox(), 'Lisbon')
    await waitFor(() =>
      expect(screen.queryByText('Say where you are based.')).not.toBeInTheDocument(),
    )
    expect(screen.getByRole('status')).toHaveTextContent('Attach your CV.')

    await user.upload(hiddenInput(), cvFile())
    await waitFor(() => expect(screen.getByRole('status')).toBeEmptyDOMElement())
    expect(screen.getByRole('button', { name: 'Replace' })).not.toHaveAccessibleDescription(
      /Attach your CV/,
    )
    for (const box of [nameBox(), emailBox(), whereBox()])
      expect(box).not.toHaveAttribute('aria-invalid')
  })

  it('asks for the CV again when the chosen file is removed after a Send', async () => {
    const { user } = renderForm()
    await user.click(sendButton())
    await screen.findByText('Enter your name.')
    await user.upload(hiddenInput(), cvFile())
    await waitFor(() => expect(screen.getByRole('status')).toBeEmptyDOMElement())
    await user.click(screen.getByRole('button', { name: 'Remove priya-raman-cv.pdf' }))
    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('Attach your CV.'))
    await waitFor(() => expect(zone()).toHaveFocus())
  })
})

describe('CareersApplyForm note count', () => {
  it('shows no count below 1,800 characters and the count from 1,800, as the note’s description', async () => {
    const { user } = renderForm()
    await pasteNote(user, 'a'.repeat(1799))
    expect(screen.queryByText(/of 2,000/)).not.toBeInTheDocument()
    expect(noteBox()).toHaveAccessibleDescription('')

    await user.type(noteBox(), 'a')
    const count = await screen.findByText('1,800 of 2,000')
    expect(noteBox()).toHaveAccessibleDescription('1,800 of 2,000')
    // Read with the field, not announced on every keystroke.
    expect(count.closest('[aria-live], [role="status"], [role="alert"]')).toBeNull()
  })

  it('counts the note without its surrounding spaces, as the limit does', async () => {
    const { user } = renderForm()
    await pasteNote(user, `   ${'a'.repeat(1799)}   `)
    expect(screen.queryByText(/of 2,000/)).not.toBeInTheDocument()
    await pasteNote(user, `  ${'a'.repeat(1843)}  `)
    expect(await screen.findByText('1,843 of 2,000')).toBeInTheDocument()
  })

  it('keeps a 2,001-character note in the field and refuses it on Send', async () => {
    const { user, onSubmit } = renderForm()
    await fill(user)
    await pasteNote(user, 'a'.repeat(2001))
    expect(screen.getByText('2,001 of 2,000')).toBeInTheDocument()
    await user.click(sendButton())
    await waitFor(() => expect(noteBox()).toHaveFocus())
    expect(screen.getByText('Keep the note under 2,000 characters.')).toBeInTheDocument()
    expect(noteBox()).toHaveValue('a'.repeat(2001))
    expect(onSubmit).not.toHaveBeenCalled()
  })
})

describe('CareersApplyForm sending', () => {
  it('sends the trimmed values, the link with its scheme and the chosen file, once', async () => {
    const { user, onSubmit } = renderForm()
    const file = cvFile()
    await fill(user, {
      name: '  Priya Raman  ',
      email: ' priya@northwind.example ',
      where: '  Lisbon, Portugal ',
      link: '  github.com/priya ',
      note: '  I ran the job scheduler at Northwind.  ',
      cv: file,
    })
    await user.click(sendButton())
    await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1))
    expect(onSubmit).toHaveBeenCalledWith({
      name: 'Priya Raman',
      email: 'priya@northwind.example',
      location: 'Lisbon, Portugal',
      link: 'https://github.com/priya',
      cv: file,
      note: 'I ran the job scheduler at Northwind.',
    })
    expect(onSubmit.mock.calls[0]![0].cv).toBe(file)
  })

  it('sends an empty link and an empty note as empty strings', async () => {
    const { user, onSubmit } = renderForm()
    await fill(user)
    await user.click(sendButton())
    await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1))
    expect(onSubmit.mock.calls[0]![0]).toMatchObject({ link: '', note: '' })
  })

  it('while sending, the button waits and a second submit does nothing', async () => {
    const send = deferred()
    const onSubmit = vi.fn(() => send.promise)
    const { user } = renderForm({ onSubmit })
    await fill(user)
    await user.click(sendButton())
    await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1))

    const waiting = screen.getByRole('button', { name: 'Sending' })
    expect(waiting).toBeDisabled()
    await user.click(waiting)
    await user.type(nameBox(), '{Enter}')
    fireEvent.submit(theForm())
    await act(async () => {})
    expect(onSubmit).toHaveBeenCalledTimes(1)
    expect(nameBox()).toHaveValue('Priya Raman')
    expect(screen.getByText('priya-raman-cv.pdf')).toBeInTheDocument()

    send.resolve()
    expect(await screen.findByRole('heading', { name: 'Application sent' })).toBeInTheDocument()
    expect(onSubmit).toHaveBeenCalledTimes(1)
  })

  it('a rejection shows its message at the top of the form with focus, keeps every value and the file, and the next send hands over the same file', async () => {
    const onSubmit = vi
      .fn<CareersApplyFormProps['onSubmit']>()
      .mockRejectedValueOnce(new Error(FAILED))
      .mockResolvedValueOnce(undefined)
    const { user } = renderForm({ onSubmit })
    const file = cvFile()
    await fill(user, { link: 'github.com/priya', note: 'I ran the job scheduler.', cv: file })
    await user.click(sendButton())

    const alert = await findAlert(FAILED)
    await waitFor(() => expect(alert).toHaveFocus())
    expect(theForm()).toContainElement(alert)
    expect(precedes(alert, nameBox())).toBe(true)
    expect(precedes(screen.getByRole('heading', { name: testApply.title }), alert)).toBe(true)

    expect(nameBox()).toHaveValue('Priya Raman')
    expect(emailBox()).toHaveValue('priya@northwind.example')
    expect(whereBox()).toHaveValue('Lisbon, Portugal')
    expect(linkBox()).toHaveValue('github.com/priya')
    expect(noteBox()).toHaveValue('I ran the job scheduler.')
    expect(screen.getByText('priya-raman-cv.pdf')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Replace' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'CV' })).not.toBeInTheDocument()
    expect(sendButton()).toBeEnabled()

    await user.click(sendButton())
    await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(2))
    expect(onSubmit.mock.calls[1]![0].cv).toBe(file)
    expect(onSubmit.mock.calls[1]![0]).toEqual(onSubmit.mock.calls[0]![0])
    expect(await screen.findByRole('heading', { name: 'Application sent' })).toBeInTheDocument()
  })

  it('a rejection with no message shows the default sentence', async () => {
    const onSubmit = vi.fn<CareersApplyFormProps['onSubmit']>().mockRejectedValueOnce(new Error(''))
    const { user } = renderForm({ onSubmit })
    await fill(user)
    await user.click(sendButton())
    const alert = await findAlert('We could not send your application. Try again.')
    await waitFor(() => expect(alert).toHaveFocus())
  })

  it('a resolution replaces the heading, the line and the form with the confirmation, its heading focused', async () => {
    const { user } = renderForm()
    await fill(user, { name: '  Priya Raman' })
    await user.click(sendButton())

    const heading = await screen.findByRole('heading', { level: 2, name: 'Application sent' })
    await waitFor(() => expect(heading).toHaveFocus())
    expect(statusLines()).toEqual([
      'Thanks, Priya.',
      testApply.reply,
      'We will write to priya@northwind.example.',
    ])
    expect(screen.getAllByRole('term').map((t) => t.textContent)).toEqual(['Role', 'CV'])
    expect(screen.getAllByRole('definition').map((d) => d.textContent)).toEqual([
      ROLE,
      'priya-raman-cv.pdf',
    ])
    const back = screen.getByRole('link', { name: 'See all open roles' })
    expect(back).toHaveAttribute('href', ROLES_HREF)
    expect(back).toHaveClass('button--variant_outline', 'button--size_sm')

    expect(screen.queryByRole('heading', { name: testApply.title })).not.toBeInTheDocument()
    expect(screen.queryByText(testApply.description!)).not.toBeInTheDocument()
    expect(screen.queryByRole('form')).not.toBeInTheDocument()
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument()
    expect(screen.getAllByRole('heading')).toHaveLength(1)
  })

  it('leads back to the roles through the host’s link component', async () => {
    const { user } = renderForm({ linkComponent: HostAnchor })
    await fill(user)
    await user.click(sendButton())
    const back = await screen.findByRole('link', { name: 'See all open roles' })
    expect(back).toHaveAttribute('href', ROLES_HREF)
    expect(back).toHaveAttribute('data-host', 'yes')
  })

  it.each([
    ['resolves', (send: ReturnType<typeof deferred>) => send.resolve()],
    ['rejects', (send: ReturnType<typeof deferred>) => send.reject(new Error('Too late'))],
  ])(
    // A smoke test: React 19 drops a state update on an unmounted tree silently, so the send's
    // guard cannot be observed here; this proves only that nothing throws or logs (the shared
    // setup fails a test on any console error).
    'smoke: a send that %s after the form has unmounted settles without throwing or logging',
    async (_, settle) => {
      const send = deferred()
      const onSubmit = vi.fn(() => send.promise)
      const { user, unmount } = renderForm({ onSubmit })
      await fill(user)
      await user.click(sendButton())
      await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1))
      unmount()
      settle(send)
      await act(async () => {
        await new Promise((done) => setTimeout(done, 0))
      })
    },
  )
})

describe('CareersApplyForm privacy line', () => {
  it('sits in the Send row and describes the button', () => {
    renderForm()
    const line = screen.getByText(testApply.privacy as string)
    expect(theForm()).toContainElement(line)
    expect(precedes(line, sendButton())).toBe(true)
    expect(sendButton()).toHaveAccessibleDescription(testApply.privacy as string)
  })

  it('is not drawn without privacy, and the button has no description', () => {
    renderForm({ privacy: undefined })
    expect(screen.queryByText(testApply.privacy as string)).not.toBeInTheDocument()
    expect(sendButton()).toHaveAccessibleDescription('')
  })
})

describe('CareersApplyForm labels', () => {
  it('overrides one string and one function, keeping the other defaults', async () => {
    const { user } = renderForm({
      labels: { send: 'Send it', thanks: (firstName) => `Cheers, ${firstName}!` },
    })
    expect(nameBox()).toBeInTheDocument()
    await fill(user)
    await user.click(screen.getByRole('button', { name: 'Send it' }))
    expect(await screen.findByText('Cheers, Priya!')).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Application sent' })).toBeInTheDocument()
  })

  it('draws the CV field’s words from labels: the zone, the hint, the required word, Replace, remove and the refusal', async () => {
    const { user } = renderForm({
      labels: {
        location: 'Where do you live?',
        locationPlaceholder: 'Town',
        cvDrop: 'Drag a CV here or',
        cvBrowse: 'pick one',
        cvChoose: 'Pick your CV',
        cvReplace: 'Swap',
        cvRemove: (name) => `Take ${name} away`,
        cvRequired: 'Needed',
        cvHint: 'PDF or Word, 5 MB at most',
        cvRefused: (names) => `Not taken: ${names.join(', ')}.`,
      },
    })
    expect(screen.getByRole('textbox', { name: 'Where do you live?' })).toHaveAttribute(
      'placeholder',
      'Town',
    )
    expect(within(zone()).getByText('Drag a CV here or', { exact: false })).toHaveTextContent(
      'Drag a CV here or pick one',
    )
    expect(within(zone()).getByText('pick one')).toBeInTheDocument()
    expect(within(zone()).getByText('Pick your CV')).toBeInTheDocument()
    expect(within(zone()).getByText('PDF or Word, 5 MB at most')).toBeInTheDocument()
    expect(zone()).not.toHaveTextContent('browse')
    expect(zone()).not.toHaveTextContent('Choose a file')
    expect(zone()).toHaveAccessibleDescription('Needed PDF or Word, 5 MB at most')

    await user.upload(hiddenInput(), cvFile())
    expect(screen.getByRole('button', { name: 'Swap' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Replace' })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Take priya-raman-cv.pdf away' })).toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: 'Remove priya-raman-cv.pdf' }),
    ).not.toBeInTheDocument()

    await pick([cvFile('portfolio.zip', 'application/zip')])
    expect(screen.getByRole('status')).toHaveTextContent('Not taken: portfolio.zip.')
  })
})
