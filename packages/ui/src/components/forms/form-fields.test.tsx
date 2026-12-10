import { act, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { css } from '../../../styled-system/css'
import { stubLayout } from '../../test/layout'
import {
  FormFooter,
  MultiSelectField,
  NumberField,
  PasswordField,
  SelectField,
  TagsField,
  TextareaField,
  TextField,
} from './form-fields'

function Tags({
  onChange,
  validate,
}: {
  onChange: (value: string[]) => void
  validate?: (tag: string) => boolean
}) {
  const [value, setValue] = useState<string[]>(['openid'])
  return (
    <>
      <TagsField
        label="Scopes"
        helper="Press Enter after each scope."
        value={value}
        onChange={(next) => {
          setValue(next)
          onChange(next)
        }}
        validate={validate}
      />
      <input aria-label="Next field" />
    </>
  )
}

describe('TagsField', () => {
  beforeEach(() => {
    stubLayout()
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('adds tags on Enter and on leaving the field, and deletes them', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<Tags onChange={onChange} />)
    const input = screen.getByRole('textbox', { name: 'Scopes' })
    expect(input).toHaveAccessibleDescription('Press Enter after each scope.')

    await user.type(input, 'profile{Enter}')
    expect(onChange).toHaveBeenLastCalledWith(['openid', 'profile'])
    // Zag empties the input after adding; user-event still tracks the typed text, so reset it.
    await user.clear(input)
    await user.type(input, 'email')
    await user.click(screen.getByRole('textbox', { name: 'Next field' }))
    await waitFor(() => expect(onChange).toHaveBeenLastCalledWith(['openid', 'profile', 'email']))

    await user.click(screen.getByRole('button', { name: 'Delete tag openid' }))
    expect(onChange).toHaveBeenLastCalledWith(['profile', 'email'])
  })

  it('refuses a tag that validate rejects', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<Tags onChange={onChange} validate={(tag) => tag.startsWith('https://')} />)
    const input = screen.getByRole('textbox', { name: 'Scopes' })
    await user.type(input, 'ftp://x{Enter}')
    expect(onChange).not.toHaveBeenCalled()
    await user.clear(input)
    await user.type(input, 'https://x{Enter}')
    expect(onChange).toHaveBeenLastCalledWith(['openid', 'https://x'])
  })
})

describe('FormFooter', () => {
  const footer = (submitting: boolean) => (
    <form>
      <input aria-label="Name" />
      <FormFooter onCancel={() => {}} submitLabel="Save changes" submitting={submitting} />
    </form>
  )

  it('gives focus back to the submit button when the wait took it to the page', () => {
    const { rerender } = render(footer(false))
    const submit = screen.getByRole('button', { name: 'Save changes' })
    submit.focus()
    rerender(footer(true))
    expect(screen.getByRole('button', { name: /Save changes/ })).toBeDisabled()
    // A browser drops focus from a button that becomes disabled; jsdom does not, so do it here.
    act(() => submit.blur())
    expect(document.activeElement).toBe(document.body)
    rerender(footer(false))
    expect(submit).toHaveFocus()
  })

  it('leaves focus alone when it moved somewhere else meanwhile', () => {
    const { rerender } = render(footer(false))
    screen.getByRole('button', { name: 'Save changes' }).focus()
    rerender(footer(true))
    const name = screen.getByRole('textbox', { name: 'Name' })
    act(() => name.focus())
    rerender(footer(false))
    expect(name).toHaveFocus()
  })
})

const roleOptions = [
  { value: 'viewer', label: 'Viewer' },
  { value: 'deployer', label: 'Deployer' },
]

describe('SelectField and MultiSelectField', () => {
  beforeEach(() => {
    stubLayout()
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  // The select recipe itself stacks a list at `popover`, above dialogs and drawers (`modal`), and
  // these fields live in dialogs; the layer comes from the recipe class, not an inline prop.
  it('opens its list with the recipe class, which carries the layer', async () => {
    const user = userEvent.setup()
    render(<SelectField label="Role" options={roleOptions} value="" onChange={() => {}} />)
    await user.click(screen.getByRole('combobox', { name: 'Role' }))
    const list = await screen.findByRole('listbox')
    expect(list).toHaveClass('select__content')
    expect(list.className).not.toMatch(/\bz_/)
  })

  it('opens a multiple list with the recipe class too', async () => {
    const user = userEvent.setup()
    render(<MultiSelectField label="Roles" options={roleOptions} value={[]} onChange={() => {}} />)
    await user.click(screen.getByRole('combobox', { name: 'Roles' }))
    const list = await screen.findByRole('listbox')
    expect(list).toHaveClass('select__content')
    expect(list.className).not.toMatch(/\bz_/)
  })

  describe('hideLabel', () => {
    const renderField = (hide?: boolean) =>
      render(
        <SelectField
          label="Team"
          hideLabel={hide}
          options={roleOptions}
          value=""
          onChange={() => {}}
        />,
      )

    it('keeps the label as the control name and hides it visually', () => {
      const { container } = renderField(true)
      expect(screen.getByRole('combobox', { name: 'Team' })).toBeInTheDocument()
      const label = container.querySelector('label')
      expect(label).toHaveTextContent('Team')
      expect(label?.className).toMatch(/\bsr_true\b/)
    })

    it('renders hideLabel={false} as the default', () => {
      const plain = renderField()
      // Generated ids differ between two renders; the markup and classes must not.
      const markup = (el: HTMLElement) => el.innerHTML.replace(/_r_[0-9a-z]+_|:r[0-9a-z]+:/g, 'ID')
      const defaultHtml = markup(plain.container)
      plain.unmount()
      const explicit = renderField(false)
      expect(markup(explicit.container)).toBe(defaultHtml)
      expect(explicit.container.querySelector('label')?.className).not.toMatch(/\bsr_true\b/)
    })

    it('works through MultiSelectField too', () => {
      render(
        <MultiSelectField
          label="Teams"
          hideLabel
          options={roleOptions}
          value={[]}
          onChange={() => {}}
        />,
      )
      expect(screen.getByRole('combobox', { name: 'Teams' })).toBeInTheDocument()
      expect(screen.getByText('Teams', { selector: 'label' }).className).toMatch(/\bsr_true\b/)
    })
  })

  describe('labelBelow', () => {
    // The class that draws the root's column bottom to top, so the label shows under the control.
    const reversed = css({ flexDirection: 'column-reverse' })
    const rootOf = (container: HTMLElement) =>
      container.querySelector<HTMLElement>('[data-scope="select"][data-part="root"]')!
    // Generated ids differ between two renders; the markup and classes must not.
    const markup = (el: HTMLElement) => el.innerHTML.replace(/_r_[0-9a-z]+_|:r[0-9a-z]+:/g, 'ID')
    const renderField = (props: { labelBelow?: boolean; hideLabel?: boolean } = {}) =>
      render(
        <SelectField label="Team" {...props} options={roleOptions} value="" onChange={() => {}} />,
      )

    it('keeps the label first in the DOM and the control’s name, drawn and under it', () => {
      const { container } = renderField({ labelBelow: true })
      const trigger = screen.getByRole('combobox', { name: 'Team' })
      const label = container.querySelector('label')!
      expect(label).toHaveTextContent(/^Team$/)
      expect(label.className).not.toMatch(/\bsr_true\b/)
      expect(label.compareDocumentPosition(trigger) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
      // The root holds both; its column is drawn reversed, so the label shows under the control.
      const root = rootOf(container)
      expect(root).toContainElement(label)
      expect(root).toContainElement(trigger)
      expect(root).toHaveClass(reversed)
    })

    it('renders labelBelow={false} as the default, whose root is not reversed', () => {
      const plain = renderField()
      const defaultHtml = markup(plain.container)
      expect(rootOf(plain.container)).not.toHaveClass(reversed)
      plain.unmount()
      const explicit = renderField({ labelBelow: false })
      expect(markup(explicit.container)).toBe(defaultHtml)
    })

    it('gives way to hideLabel: the label is hidden and the root is not reversed', () => {
      const hidden = renderField({ hideLabel: true })
      const hiddenHtml = markup(hidden.container)
      hidden.unmount()
      const both = renderField({ hideLabel: true, labelBelow: true })
      expect(markup(both.container)).toBe(hiddenHtml)
      expect(rootOf(both.container)).not.toHaveClass(reversed)
      expect(both.container.querySelector('label')?.className).toMatch(/\bsr_true\b/)
      expect(screen.getByRole('combobox', { name: 'Team' })).toBeInTheDocument()
    })

    it('works through MultiSelectField, the helper and error after the label', () => {
      const { container } = render(
        <MultiSelectField
          label="Teams"
          labelBelow
          options={roleOptions}
          value={[]}
          onChange={() => {}}
          helper="Pick any number."
          error="Pick one."
        />,
      )
      const trigger = screen.getByRole('combobox', { name: 'Teams' })
      expect(trigger).toHaveAccessibleDescription(/Pick any number\./)
      const root = rootOf(container)
      expect(root).toHaveClass(reversed)
      // The messages are outside the reversed root and after it: drawn under the label.
      for (const text of ['Pick any number.', 'Pick one.']) {
        const message = screen.getByText(text)
        expect(root).not.toContainElement(message)
        expect(
          root.compareDocumentPosition(message) & Node.DOCUMENT_POSITION_FOLLOWING,
        ).toBeTruthy()
      }
    })
  })

  const clusterOptions = ['east', 'west', 'north', 'south'].map((value) => ({
    value,
    label: value,
  }))

  it('shows every chosen label as a chip by default', () => {
    render(
      <MultiSelectField
        label="Clusters"
        options={clusterOptions}
        value={['east', 'west', 'north']}
        onChange={() => {}}
      />,
    )
    const trigger = screen.getByRole('combobox', { name: 'Clusters' })
    for (const label of ['east', 'west', 'north']) {
      expect(within(trigger).getByText(label)).toBeInTheDocument()
    }
    expect(within(trigger).queryByText(/^\+/)).toBeNull()
  })

  it('caps the chips at maxChips and counts the rest as +N', () => {
    const { rerender } = render(
      <MultiSelectField
        label="Clusters"
        options={clusterOptions}
        value={['east', 'west', 'north', 'south']}
        onChange={() => {}}
        maxChips={2}
      />,
    )
    const trigger = screen.getByRole('combobox', { name: 'Clusters' })
    expect(within(trigger).getByText('east')).toBeInTheDocument()
    expect(within(trigger).getByText('west')).toBeInTheDocument()
    expect(within(trigger).queryByText('north')).toBeNull()
    expect(within(trigger).getByText('+2')).toBeInTheDocument()

    rerender(
      <MultiSelectField
        label="Clusters"
        options={clusterOptions}
        value={['east', 'west']}
        onChange={() => {}}
        maxChips={2}
      />,
    )
    expect(within(trigger).queryByText(/^\+/)).toBeNull()
  })

  it('shows the placeholder when nothing is chosen', () => {
    render(
      <MultiSelectField
        label="Clusters"
        options={clusterOptions}
        value={[]}
        onChange={() => {}}
        placeholder="All clusters"
        maxChips={2}
      />,
    )
    expect(screen.getByRole('combobox', { name: 'Clusters' })).toHaveTextContent('All clusters')
  })
})

describe('NumberField', () => {
  it('puts the input beside the stepper column, with both steppers', () => {
    render(<NumberField label="Port" value={587} onChange={() => {}} />)
    const input = screen.getByRole('spinbutton', { name: 'Port' })
    const increment = screen.getByRole('button', { name: 'increment value' })
    const decrement = screen.getByRole('button', { name: 'decrease value' })

    // Park's control is the absolutely placed stepper column: it holds the triggers, and the input
    // is its sibling inside the root, so the input keeps the field's full width.
    const control = increment.parentElement
    expect(control).toHaveAttribute('data-part', 'control')
    expect(control).toContainElement(decrement)
    expect(control).not.toContainElement(input)
    expect(input.parentElement).toHaveAttribute('data-part', 'root')
    expect(input.parentElement).toBe(control?.parentElement)
  })

  it('steps the value with its triggers', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<NumberField label="Port" value={587} onChange={onChange} />)
    await user.click(screen.getByRole('button', { name: 'increment value' }))
    expect(onChange).toHaveBeenLastCalledWith(588)
    await waitFor(() => expect(screen.getByRole('spinbutton', { name: 'Port' })).toHaveValue('588'))
  })
})

/** Each field that takes `required`, drawn with or without it, and the control it draws. */
const requiredCases = [
  {
    name: 'TextField',
    draw: (required: boolean) => <TextField label="Name" required={required} />,
    control: () => screen.getByRole('textbox', { name: 'Name' }),
  },
  {
    name: 'PasswordField',
    draw: (required: boolean) => <PasswordField label="Password" required={required} />,
    control: () => document.querySelector<HTMLInputElement>('input[type="password"]')!,
  },
  {
    name: 'TextareaField',
    draw: (required: boolean) => <TextareaField label="Message" required={required} />,
    control: () => screen.getByRole('textbox', { name: 'Message' }),
  },
  {
    name: 'NumberField',
    draw: (required: boolean) => (
      <NumberField label="Replicas" required={required} value={Number.NaN} onChange={() => {}} />
    ),
    control: () => screen.getByRole('spinbutton', { name: 'Replicas' }),
  },
]

const asterisk = (container: HTMLElement) =>
  container.querySelector('label [data-part="required-indicator"]')

describe('a required field', () => {
  it.each(requiredCases)(
    '$name with required: the asterisk, hidden from assistive technology, and a required control',
    ({ draw, control }) => {
      const { container } = render(draw(true))
      expect(control()).toBeRequired()
      expect(asterisk(container)).toHaveTextContent('*')
      expect(asterisk(container)).toHaveAttribute('aria-hidden', 'true')
    },
  )

  it.each(requiredCases)(
    '$name without required: no asterisk and not required',
    ({ draw, control }) => {
      const { container } = render(draw(false))
      expect(control()).not.toBeRequired()
      expect(asterisk(container)).toBeNull()
    },
  )

  it('SelectField with required: the asterisk, and the trigger is aria-required', () => {
    const { container } = render(
      <SelectField
        label="Topic"
        required
        options={[{ value: 'sales', label: 'Sales' }]}
        value=""
        onChange={() => {}}
      />,
    )
    expect(screen.getByRole('combobox', { name: 'Topic' })).toHaveAttribute('aria-required', 'true')
    expect(asterisk(container)).toHaveTextContent('*')
  })

  it.each(['email', 'url'] as const)('TextField keeps type="%s" on its input', (type) => {
    render(<TextField label="Address" type={type} />)
    expect(screen.getByRole('textbox', { name: 'Address' })).toHaveAttribute('type', type)
  })
})
