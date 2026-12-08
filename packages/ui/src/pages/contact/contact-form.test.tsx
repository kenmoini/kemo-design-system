import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ContactForm } from './contact-form'
import { testTopics } from './test-content'
import type { ContactFormProps } from './types'

type User = ReturnType<typeof userEvent.setup>

const SUPPORT_NOTE =
  'Already a customer? The Help menu in the console reaches the engineer on call faster than this form.'
const SECURITY_NOTE =
  'Please do not put the details of a vulnerability in this form. Write to security@kemo.example and we will send an encryption key.'

/** Renders the form with the four topics as cards; `onSubmit` is a resolving mock unless given. */
function renderForm(props: Partial<ContactFormProps> = {}) {
  const onSubmit = vi.fn<ContactFormProps['onSubmit']>()
  const user = userEvent.setup()
  const view = render(
    <ContactForm topics={testTopics} topicControl="cards" onSubmit={onSubmit} {...props} />,
  )
  return { user, onSubmit, ...view }
}

const nameBox = () => screen.getByRole('textbox', { name: 'Name' })
const emailBox = () => screen.getByRole('textbox', { name: 'Work email' })
const companyBox = () => screen.getByRole('textbox', { name: 'Company (optional)' })
const messageBox = () => screen.getByRole('textbox', { name: 'Message' })
const sendButton = () => screen.getByRole('button', { name: 'Send message' })
const formOf = () => nameBox().closest('form')!

/**
 * The box that takes focus for the alert: the alert itself or the nearest script-focusable element
 * around it (the shared alert takes no `tabIndex`). It holds no field.
 */
function alertBox(alert: HTMLElement) {
  const box = alert.closest<HTMLElement>('[tabindex="-1"]')
  expect(box).not.toBeNull()
  expect(box).not.toContainElement(nameBox())
  return box
}

const precedes = (a: Element, b: Element) =>
  (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0

async function fill(
  user: User,
  {
    name = 'Priya Raman',
    email = 'priya@northwind.example',
    company = '',
    message = 'We run forty services and want to move them next quarter.',
  } = {},
) {
  if (name) await user.type(nameBox(), name)
  if (email) await user.type(emailBox(), email)
  if (company) await user.type(companyBox(), company)
  if (message) await user.type(messageBox(), message)
}

/** Replaces the message with `text` in one input event (typing 2,000 keys is slow). */
async function pasteMessage(user: User, text: string) {
  await user.clear(messageBox())
  await user.click(messageBox())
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

describe('ContactForm topic', () => {
  it('chooses the first topic by default, as radio cards labelled "What is it about?"', () => {
    renderForm()
    const group = screen.getByRole('radiogroup', { name: 'What is it about?' })
    expect(within(group).getAllByRole('radio')).toHaveLength(4)
    expect(screen.getByRole('radio', { name: 'Sales' })).toBeChecked()
    expect(screen.getByText('Sales replies within one working day.')).toBeInTheDocument()
  })

  it('chooses defaultTopic when it names a topic, and the first when it does not', () => {
    const { unmount } = renderForm({ defaultTopic: 'security' })
    expect(screen.getByRole('radio', { name: 'Security' })).toBeChecked()
    expect(screen.getByText('Security replies within four hours.')).toBeInTheDocument()
    unmount()
    renderForm({ defaultTopic: 'nope' })
    expect(screen.getByRole('radio', { name: 'Sales' })).toBeChecked()
  })

  it('chooses defaultTopic in the select too', () => {
    renderForm({ topicControl: 'select', defaultTopic: 'support' })
    expect(screen.getByRole('combobox', { name: 'Topic' })).toHaveTextContent('Support')
    expect(screen.getByText('Support replies within four working hours.')).toBeInTheDocument()
  })

  it('cards: the reply beside Send and the note under the cards follow the chosen topic', async () => {
    const { user } = renderForm()
    const group = screen.getByRole('radiogroup', { name: 'What is it about?' })
    expect(screen.queryByText(SUPPORT_NOTE)).not.toBeInTheDocument()
    expect(sendButton()).toHaveAccessibleDescription('Sales replies within one working day.')

    await user.click(screen.getByRole('radio', { name: 'Support' }))
    expect(screen.getByText(SUPPORT_NOTE)).toBeInTheDocument()
    expect(group).toHaveAccessibleDescription(SUPPORT_NOTE)
    expect(sendButton()).toHaveAccessibleDescription('Support replies within four working hours.')

    await user.click(screen.getByRole('radio', { name: 'Security' }))
    expect(screen.queryByText(SUPPORT_NOTE)).not.toBeInTheDocument()
    expect(group).toHaveAccessibleDescription(SECURITY_NOTE)
    expect(screen.getByRole('link', { name: 'security@kemo.example' })).toHaveAttribute(
      'href',
      'mailto:security@kemo.example',
    )
    expect(screen.getByText('Security replies within four hours.')).toBeInTheDocument()

    await user.click(screen.getByRole('radio', { name: 'Something else' }))
    expect(group).toHaveAccessibleDescription('')
    expect(screen.getByText('We reply within three working days.')).toBeInTheDocument()
  })

  it('select: a combobox labelled "Topic" drives the same value, reply and note', async () => {
    const { user, onSubmit } = renderForm({ topicControl: 'select' })
    expect(screen.queryByRole('radiogroup')).not.toBeInTheDocument()
    const trigger = screen.getByRole('combobox', { name: 'Topic' })
    expect(trigger).toHaveTextContent('Sales')
    expect(screen.getByText('Sales replies within one working day.')).toBeInTheDocument()

    await user.click(trigger)
    await user.click(await screen.findByRole('option', { name: 'Security' }))
    // The closing select hands focus back to its trigger a moment later.
    await waitFor(() => expect(trigger).toHaveFocus())
    expect(trigger).toHaveTextContent('Security')
    expect(trigger).toHaveAccessibleDescription(SECURITY_NOTE)
    expect(sendButton()).toHaveAccessibleDescription('Security replies within four hours.')

    await fill(user)
    await user.click(sendButton())
    await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1))
    expect(onSubmit.mock.calls[0]![0].topic).toBe('security')
  })

  it('with one topic, shows the one card chosen and sends it', async () => {
    const { user, onSubmit } = renderForm({ topics: [testTopics[2]!] })
    expect(screen.getAllByRole('radio')).toHaveLength(1)
    expect(screen.getByRole('radio', { name: 'Security' })).toBeChecked()
    expect(screen.getByText('Security replies within four hours.')).toBeInTheDocument()
    await fill(user)
    await user.click(sendButton())
    await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1))
    expect(onSubmit.mock.calls[0]![0].topic).toBe('security')
  })

  it('with no topics, has no topic control and no reply line, and sends an empty topic', async () => {
    for (const topicControl of ['cards', 'select'] as const) {
      const { user, onSubmit, unmount } = renderForm({ topics: [], topicControl })
      expect(screen.queryByRole('radiogroup')).not.toBeInTheDocument()
      expect(screen.queryByRole('combobox')).not.toBeInTheDocument()
      expect(screen.queryByText(/replies within/)).not.toBeInTheDocument()
      expect(sendButton()).toHaveAccessibleDescription('')
      await fill(user)
      await user.click(sendButton())
      await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1))
      expect(onSubmit.mock.calls[0]![0].topic).toBe('')
      unmount()
    }
  })
})

describe('ContactForm validation', () => {
  it('marks the three required fields and says the company is optional', () => {
    renderForm()
    expect(nameBox()).toBeRequired()
    expect(emailBox()).toBeRequired()
    expect(messageBox()).toBeRequired()
    expect(companyBox()).not.toBeRequired()
    expect(emailBox()).toHaveAttribute('placeholder', 'you@company.com')
    expect(messageBox()).toHaveAttribute('placeholder', 'What should we know?')
  })

  it('validates nothing before the first Send', async () => {
    const { user } = renderForm()
    await user.type(emailBox(), 'priya@kemo')
    await user.tab()
    await user.type(messageBox(), ' ')
    await user.clear(messageBox())
    await user.tab()
    expect(screen.queryByText('Enter a valid email address.')).not.toBeInTheDocument()
    expect(screen.queryByText('Write a message.')).not.toBeInTheDocument()
    expect(emailBox()).not.toHaveAttribute('aria-invalid')
  })

  it('an empty Send shows each missing field its message, tied to it, with focus on Name', async () => {
    const { user, onSubmit } = renderForm()
    await user.click(sendButton())
    await waitFor(() => expect(nameBox()).toHaveFocus())
    expect(nameBox()).toHaveAccessibleDescription('Enter your name.')
    expect(emailBox()).toHaveAccessibleDescription('Enter a valid email address.')
    expect(messageBox()).toHaveAccessibleDescription('Write a message.')
    for (const box of [nameBox(), emailBox(), messageBox()])
      expect(box).toHaveAttribute('aria-invalid', 'true')
    expect(companyBox()).not.toHaveAttribute('aria-invalid')
    expect(onSubmit).not.toHaveBeenCalled()
  })

  it('moves focus to the first field in error in the order of the form', async () => {
    const { user } = renderForm()
    await user.type(nameBox(), 'Priya')
    await user.click(sendButton())
    await waitFor(() => expect(emailBox()).toHaveFocus())
    await user.type(emailBox(), 'priya@northwind.example')
    await user.click(sendButton())
    await waitFor(() => expect(messageBox()).toHaveFocus())
  })

  it('clears a field its error as it is fixed, without another Send', async () => {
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
    expect(nameBox()).not.toHaveAttribute('aria-invalid')
    expect(screen.getByText('Write a message.')).toBeInTheDocument()
  })
})

describe('ContactForm message count', () => {
  it('shows no count below 1,800 characters and the count from 1,800, as the field its description', async () => {
    const { user } = renderForm()
    await pasteMessage(user, 'a'.repeat(1799))
    expect(screen.queryByText(/of 2,000/)).not.toBeInTheDocument()
    expect(messageBox()).toHaveAccessibleDescription('')

    await user.type(messageBox(), 'a')
    const count = await screen.findByText('1,800 of 2,000')
    expect(messageBox()).toHaveAccessibleDescription('1,800 of 2,000')
    // Read with the field, not announced on every keystroke.
    expect(count.closest('[aria-live], [role="status"], [role="alert"]')).toBeNull()
  })

  it('counts the message without its surrounding spaces, as the limit does', async () => {
    const { user } = renderForm()
    await pasteMessage(user, `   ${'a'.repeat(1799)}   `)
    expect(screen.queryByText(/of 2,000/)).not.toBeInTheDocument()
    await pasteMessage(user, `  ${'a'.repeat(1843)}  `)
    expect(await screen.findByText('1,843 of 2,000')).toBeInTheDocument()
  })

  it('keeps a 2,001-character message in the field and refuses it on Send', async () => {
    const { user, onSubmit } = renderForm()
    await fill(user, { message: '' })
    await pasteMessage(user, 'a'.repeat(2001))
    expect(messageBox()).toHaveValue('a'.repeat(2001))
    expect(screen.getByText('2,001 of 2,000')).toBeInTheDocument()
    await user.click(sendButton())
    await waitFor(() => expect(messageBox()).toHaveFocus())
    expect(screen.getByText('Keep the message under 2,000 characters.')).toBeInTheDocument()
    expect(messageBox()).toHaveValue('a'.repeat(2001))
    expect(onSubmit).not.toHaveBeenCalled()
  })
})

describe('ContactForm sending', () => {
  let scrollIntoView: ReturnType<typeof vi.fn>

  beforeEach(() => {
    // jsdom has no scrollIntoView; the form calls it only where it exists.
    scrollIntoView = vi.fn()
    Object.defineProperty(HTMLElement.prototype, 'scrollIntoView', {
      configurable: true,
      writable: true,
      value: scrollIntoView,
    })
  })

  afterEach(() => {
    delete (HTMLElement.prototype as { scrollIntoView?: unknown }).scrollIntoView
  })

  it('sends the trimmed values, once', async () => {
    const { user, onSubmit } = renderForm()
    await fill(user, {
      name: '  Priya Raman  ',
      email: ' priya@northwind.example ',
      company: '  Northwind ',
      message: '  We run forty services.  ',
    })
    await user.click(sendButton())
    await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1))
    expect(onSubmit).toHaveBeenCalledWith({
      topic: 'sales',
      name: 'Priya Raman',
      email: 'priya@northwind.example',
      company: 'Northwind',
      message: 'We run forty services.',
    })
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
    fireEvent.submit(formOf())
    await act(async () => {})
    expect(onSubmit).toHaveBeenCalledTimes(1)
    expect(nameBox()).toHaveValue('Priya Raman')
    expect(messageBox()).toHaveValue('We run forty services and want to move them next quarter.')

    send.resolve()
    expect(await screen.findByRole('heading', { name: 'Message sent' })).toBeInTheDocument()
    expect(onSubmit).toHaveBeenCalledTimes(1)
  })

  it('a rejection shows its message in an alert at the top that has focus, and keeps every value', async () => {
    const onSubmit = vi.fn(() =>
      Promise.reject(
        new Error(
          'We could not send your message. Nothing was lost: try again, or write to sales@kemo.example.',
        ),
      ),
    )
    const { user } = renderForm({ onSubmit })
    await user.click(screen.getByRole('radio', { name: 'Security' }))
    await fill(user, { company: 'Northwind' })
    await user.click(sendButton())

    const alert = await screen.findByRole('alert')
    expect(alert).toHaveTextContent(
      'We could not send your message. Nothing was lost: try again, or write to sales@kemo.example.',
    )
    // At the top of the form, before the topic control.
    expect(precedes(alert, screen.getByRole('radiogroup'))).toBe(true)
    await waitFor(() => expect(alertBox(alert)).toHaveFocus())
    expect(scrollIntoView).toHaveBeenCalledTimes(1)
    expect(scrollIntoView.mock.contexts[0]).toBe(alertBox(alert))

    expect(screen.getByRole('radio', { name: 'Security' })).toBeChecked()
    expect(nameBox()).toHaveValue('Priya Raman')
    expect(emailBox()).toHaveValue('priya@northwind.example')
    expect(companyBox()).toHaveValue('Northwind')
    expect(messageBox()).toHaveValue('We run forty services and want to move them next quarter.')
    expect(sendButton()).toBeEnabled()
  })

  it('a rejection with no message shows the default sentence, and a second rejection takes focus again', async () => {
    const onSubmit = vi
      .fn<ContactFormProps['onSubmit']>()
      .mockRejectedValueOnce(new Error(''))
      .mockRejectedValueOnce(undefined)
    const { user } = renderForm({ onSubmit })
    await fill(user)
    await user.click(sendButton())
    const first = await screen.findByRole('alert')
    expect(first).toHaveTextContent('We could not send your message. Try again.')
    await waitFor(() => expect(alertBox(first)).toHaveFocus())

    await user.click(nameBox())
    await user.click(sendButton())
    await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(2))
    await waitFor(() => expect(alertBox(screen.getByRole('alert'))).toHaveFocus())
    expect(screen.getByRole('alert')).toHaveTextContent(
      'We could not send your message. Try again.',
    )
    expect(screen.getAllByRole('alert')).toHaveLength(1)
    expect(scrollIntoView).toHaveBeenCalledTimes(2)
  })

  it('a resolution shows the confirmation, with focus on its heading', async () => {
    const { user, onSubmit } = renderForm()
    await user.click(screen.getByRole('radio', { name: 'Support' }))
    await fill(user, { name: '  Priya Raman', message: 'We run forty services.' })
    await user.click(sendButton())

    const heading = await screen.findByRole('heading', { level: 2, name: 'Message sent' })
    await waitFor(() => expect(heading).toHaveFocus())
    expect(heading).toHaveAttribute('tabindex', '-1')
    const status = screen.getByRole('status')
    expect(status).toContainElement(heading)
    expect(within(status).getByText('Thanks, Priya.')).toBeInTheDocument()
    expect(
      within(status).getByText('Support replies within four working hours.'),
    ).toBeInTheDocument()
    expect(
      within(status).getByText('We will write to priya@northwind.example.'),
    ).toBeInTheDocument()
    const terms = within(status)
      .getAllByRole('term')
      .map((t) => t.textContent)
    const definitions = within(status)
      .getAllByRole('definition')
      .map((d) => d.textContent)
    expect(terms).toEqual(['Topic', 'Message'])
    expect(definitions).toEqual(['Support', 'We run forty services.'])
    expect(within(status).getByRole('button', { name: 'Send another message' })).toBeInTheDocument()
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument()
    expect(onSubmit).toHaveBeenCalledTimes(1)
  })

  it('"Send another message" brings back an empty form with the same topic and focus on Name', async () => {
    const { user } = renderForm()
    await user.click(screen.getByRole('radio', { name: 'Security' }))
    await fill(user, { company: 'Northwind' })
    await user.click(sendButton())
    await user.click(await screen.findByRole('button', { name: 'Send another message' }))

    await waitFor(() => expect(nameBox()).toHaveFocus())
    expect(nameBox()).toHaveValue('')
    expect(emailBox()).toHaveValue('')
    expect(companyBox()).toHaveValue('')
    expect(messageBox()).toHaveValue('')
    expect(screen.getByRole('radio', { name: 'Security' })).toBeChecked()
    expect(screen.getByText('Security replies within four hours.')).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: 'Message sent' })).not.toBeInTheDocument()
    // A new form: nothing is validated until its first Send.
    await user.type(emailBox(), 'x')
    expect(screen.queryByText('Enter a valid email address.')).not.toBeInTheDocument()
  })

  it('keeps the chosen topic of the select across "Send another message"', async () => {
    const { user } = renderForm({ topicControl: 'select', defaultTopic: 'other' })
    await fill(user)
    await user.click(sendButton())
    await user.click(await screen.findByRole('button', { name: 'Send another message' }))
    await waitFor(() => expect(nameBox()).toHaveFocus())
    expect(screen.getByRole('combobox', { name: 'Topic' })).toHaveTextContent('Something else')
  })

  it.each([
    ['resolves', (send: ReturnType<typeof deferred>) => send.resolve()],
    ['rejects', (send: ReturnType<typeof deferred>) => send.reject(new Error('Too late'))],
  ])(
    'a send that %s after the form has unmounted changes nothing and logs nothing',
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
      expect(scrollIntoView).not.toHaveBeenCalled()
    },
  )
})

describe('ContactForm labels', () => {
  it('overrides one string and one function, keeping the other defaults', async () => {
    const { user } = renderForm({
      labels: { send: 'Send it', thanks: (firstName) => `Cheers, ${firstName}!` },
    })
    expect(nameBox()).toBeInTheDocument()
    await fill(user)
    await user.click(screen.getByRole('button', { name: 'Send it' }))
    expect(await screen.findByText('Cheers, Priya!')).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Message sent' })).toBeInTheDocument()
  })
})
