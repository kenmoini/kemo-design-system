import { act, createEvent, fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createRef, type Ref, useState } from 'react'
import { describe, expect, it, onTestFinished, vi } from 'vitest'
import { FileField, type FileFieldProps } from './file-field'

const DOCX = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
const ACCEPT = {
  'application/pdf': ['.pdf'],
  'application/msword': ['.doc'],
  [DOCX]: ['.docx'],
}
const MAX = 5 * 1024 * 1024
const HINT = 'One PDF or Word file, up to 5 MB'

/** A file of a type and a size the test controls; the content stays a few bytes. */
function makeFile(name: string, type = 'application/pdf', size?: number) {
  const file = new File(['%PDF'], name, { type })
  if (size !== undefined) Object.defineProperty(file, 'size', { value: size })
  return file
}

type HarnessProps = Omit<
  FileFieldProps,
  'label' | 'value' | 'onChange' | 'accept' | 'maxFileSize'
> & {
  initial?: File[]
  onChange?: (files: File[]) => void
  fieldRef?: Ref<HTMLElement>
}

/** The field as a form holds it: `value` lives in the parent and changes only through `onChange`. */
function Harness({ initial = [], onChange = () => {}, fieldRef, ...rest }: HarnessProps) {
  const [value, setValue] = useState<File[]>(initial)
  return (
    <FileField
      ref={fieldRef}
      label="CV"
      accept={ACCEPT}
      maxFileSize={MAX}
      hint={HINT}
      value={value}
      onChange={(next) => {
        setValue(next)
        onChange(next)
      }}
      {...rest}
    />
  )
}

const hiddenInput = () => document.querySelector<HTMLInputElement>('input[type="file"]')!
const zone = () => screen.getByRole('button', { name: 'CV' })
const queryZone = () => screen.queryByRole('button', { name: 'CV' })
const status = () => screen.getByRole('status')

/** What the browser's file picker does when it closes: the input's files change and it fires `input`. */
async function pick(files: File[]) {
  await act(async () => {
    fireEvent.input(hiddenInput(), { target: { files } })
    await new Promise((resolve) => setTimeout(resolve, 0))
  })
}

/** jsdom has no `DataTransfer`: a plain object with the parts Zag reads stands in for one. */
function transfer(files: File[]) {
  return {
    types: ['Files'],
    files,
    dropEffect: 'none',
    items: files.map((file) => ({
      kind: 'file',
      type: file.type,
      getAsFile: () => file,
      webkitGetAsEntry: () => ({ isFile: true, isDirectory: false, name: file.name }),
    })),
  }
}

/** A drag over `target` and a drop of `files` on it, settled. */
async function drop(target: Element, files: File[]) {
  const dataTransfer = transfer(files)
  await act(async () => {
    fireEvent.dragOver(target, { dataTransfer })
    fireEvent.drop(target, { dataTransfer })
    await new Promise((resolve) => setTimeout(resolve, 0))
  })
}

describe('FileField', () => {
  it('is a labelled zone: a button named by the label and described by the hint', () => {
    render(<Harness />)
    const button = zone()
    expect(button).toHaveAttribute('tabindex', '0')
    expect(button).toHaveAccessibleDescription(HINT)
    expect(button).not.toHaveAttribute('aria-invalid')
    expect(screen.getByText('CV', { selector: 'label' })).toBeInTheDocument()
    expect(screen.queryByRole('listitem')).not.toBeInTheDocument()
    expect(status()).toBeEmptyDOMElement()
  })

  it('draws "drop … browse" from md and "Choose a file" below, both in the DOM, each hidden by one rule', () => {
    render(<Harness />)
    const wide = within(zone()).getByText('Drop a file here or', { exact: false })
    expect(wide).toHaveTextContent('Drop a file here or browse')
    expect(wide.className).toContain('mdDown:d_none')
    const narrow = within(zone()).getByText('Choose a file')
    expect(narrow.className).toContain('md:d_none')
    expect(narrow.className).not.toContain('mdDown')
  })

  it('takes its words and its name from labels', async () => {
    render(
      <Harness
        labels={{
          zone: 'Your CV',
          drop: 'Drop your CV here or',
          browse: 'pick one',
          choose: 'Choose your CV',
          replace: 'Swap',
          remove: (name) => `Take away ${name}`,
        }}
      />,
    )
    const named = screen.getByRole('button', { name: 'Your CV' })
    expect(within(named).getByText('Drop your CV here or', { exact: false })).toHaveTextContent(
      'Drop your CV here or pick one',
    )
    expect(within(named).getByText('pick one')).toBeInTheDocument()
    expect(within(named).getByText('Choose your CV')).toBeInTheDocument()
    expect(named).not.toHaveTextContent('Drop a file here or')
    expect(named).not.toHaveTextContent('Choose a file')
    expect(queryZone()).not.toBeInTheDocument()

    await userEvent.setup().upload(hiddenInput(), makeFile('a.pdf'))
    expect(screen.getByRole('button', { name: 'Swap' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Take away a.pdf' })).toBeInTheDocument()
  })

  it('tells assistive technology the field is required, in the zone’s description', () => {
    const { unmount } = render(<Harness required />)
    expect(zone()).toHaveAccessibleDescription(`Required ${HINT}`)
    // Said, not drawn: the word is visually hidden inside the zone.
    expect(within(zone()).getByText('Required').className).toContain('sr_true')
    unmount()

    render(<Harness required labels={{ required: 'Must have' }} error="Attach your CV." />)
    expect(zone()).toHaveAccessibleDescription(`Must have Attach your CV. ${HINT}`)
  })

  it('says nothing of requiredness when the field is optional', () => {
    render(<Harness />)
    expect(zone()).toHaveAccessibleDescription(HINT)
    expect(within(zone()).queryByText('Required')).not.toBeInTheDocument()
  })

  it("names the zone with labels.zone over the field's label", () => {
    render(<Harness labels={{ zone: 'Your CV', drop: 'Drop your CV here or' }} />)
    const named = screen.getByRole('button', { name: 'Your CV' })
    expect(named).toHaveTextContent('Drop your CV here or browse')
    expect(queryZone()).not.toBeInTheDocument()
  })

  it('accepts a file once through the picker and shows its row: tile, name, size, Replace and remove', async () => {
    const onChange = vi.fn()
    const user = userEvent.setup()
    render(<Harness onChange={onChange} />)
    const cv = makeFile('priya-raman-cv.pdf', 'application/pdf', 184_000)
    await user.upload(hiddenInput(), cv)
    expect(onChange).toHaveBeenCalledTimes(1)
    expect(onChange).toHaveBeenCalledWith([cv])
    expect(queryZone()).not.toBeInTheDocument()
    const row = screen.getByRole('listitem')
    expect(row).toHaveTextContent('priya-raman-cv.pdf')
    expect(row).toHaveTextContent('184 kB')
    expect(row).toHaveTextContent('PDF')
    expect(within(row).getByRole('button', { name: 'Replace' })).toBeInTheDocument()
    expect(
      within(row).getByRole('button', { name: 'Remove priya-raman-cv.pdf' }),
    ).toBeInTheDocument()
    // The rule stays, as a hint under the row.
    expect(screen.getByText(HINT)).toBeInTheDocument()
    expect(status()).toBeEmptyDOMElement()
  })

  it('describes Replace by the chosen file’s name, then the rule, so the pick is heard there', async () => {
    render(<Harness />)
    act(() => zone().focus())
    await pick([makeFile('priya-raman-cv.pdf')])
    const replace = screen.getByRole('button', { name: 'Replace' })
    expect(replace).toHaveFocus()
    expect(replace).toHaveAccessibleDescription(`priya-raman-cv.pdf ${HINT}`)
  })

  it.each([
    [13, '13 B'],
    [999, '999 B'],
    [1_200, '1.2 kB'],
    [1_400_000, '1.4 MB'],
  ])('shows a size of %i bytes as "%s"', (size, shown) => {
    const props = { label: 'CV', accept: ACCEPT, maxFileSize: MAX, onChange: () => {} }
    render(<FileField {...props} value={[makeFile('cv.pdf', 'application/pdf', size)]} />)
    expect(screen.getByRole('listitem')).toHaveTextContent(`cv.pdf${shown}`)
  })

  it('draws a file icon in the tile for a name without a short extension', () => {
    const props = { label: 'CV', accept: ACCEPT, maxFileSize: MAX, onChange: () => {} }
    render(<FileField {...props} value={[makeFile('resume', '')]} />)
    const tile = screen.getByRole('listitem').firstElementChild!
    expect(tile).toHaveAttribute('aria-hidden', 'true')
    expect(tile).toHaveTextContent('')
    expect(tile.querySelector('svg')).not.toBeNull()
  })

  it('accepts a file with an empty type by its extension', async () => {
    const onChange = vi.fn()
    render(<Harness onChange={onChange} />)
    const cv = makeFile('cv.pdf', '')
    await userEvent.setup().upload(hiddenInput(), cv)
    expect(onChange).toHaveBeenCalledWith([cv])
    expect(screen.getByRole('listitem')).toHaveTextContent('cv.pdf')
  })

  it('remove calls onChange([]) and brings the zone back with focus on it', async () => {
    const onChange = vi.fn()
    const user = userEvent.setup()
    render(<Harness onChange={onChange} initial={[makeFile('cv.pdf')]} />)
    await user.click(screen.getByRole('button', { name: 'Remove cv.pdf' }))
    expect(onChange).toHaveBeenCalledTimes(1)
    expect(onChange).toHaveBeenCalledWith([])
    expect(zone()).toHaveFocus()
    expect(screen.queryByRole('listitem')).not.toBeInTheDocument()
  })

  it('Replace opens the file picker; a good file picked there takes the chosen one’s place', async () => {
    const onChange = vi.fn()
    const user = userEvent.setup()
    const opened = vi.spyOn(HTMLInputElement.prototype, 'click')
    onTestFinished(() => opened.mockRestore())
    render(<Harness onChange={onChange} initial={[makeFile('old.pdf')]} />)
    const replace = screen.getByRole('button', { name: 'Replace' })
    await user.click(replace)
    await vi.waitFor(() => expect(opened).toHaveBeenCalledTimes(1))
    expect(opened.mock.contexts[0]).toBe(hiddenInput())
    expect(replace).toHaveFocus()

    const next = makeFile('new.docx', DOCX)
    await pick([next])
    expect(onChange).toHaveBeenCalledTimes(1)
    expect(onChange).toHaveBeenCalledWith([next])
    expect(screen.getAllByRole('listitem')).toHaveLength(1)
    expect(screen.getByRole('listitem')).toHaveTextContent('new.docx')
    // The row stays in place, so focus stays on Replace.
    expect(screen.getByRole('button', { name: 'Replace' })).toHaveFocus()
    expect(status()).toBeEmptyDOMElement()
  })

  it('moves focus from the zone to Replace when a file picked through the zone replaces it', async () => {
    render(<Harness />)
    act(() => zone().focus())
    await pick([makeFile('cv.pdf')])
    expect(screen.getByRole('button', { name: 'Replace' })).toHaveFocus()
  })

  it('moves focus from the hidden input to Replace when a pick started from the label is taken', async () => {
    render(<Harness />)
    // A click on the label focuses the hidden input it is for, then opens the picker.
    await userEvent.setup().click(screen.getByText('CV', { selector: 'label' }))
    expect(hiddenInput()).toHaveFocus()
    await pick([makeFile('cv.pdf')])
    expect(screen.getByRole('button', { name: 'Replace' })).toHaveFocus()
  })

  it.each([
    ['the zone', [] as File[], () => zone()],
    ['Replace', [makeFile('cv.pdf')], () => screen.getByRole('button', { name: 'Replace' })],
  ])(
    'moves focus from the hidden input to %s when a pick started from the label is refused',
    async (_, initial, target) => {
      render(<Harness initial={initial} />)
      await userEvent.setup().click(screen.getByText('CV', { selector: 'label' }))
      expect(hiddenInput()).toHaveFocus()
      await pick([makeFile('portfolio.zip', 'application/zip')])
      expect(status()).toHaveTextContent('portfolio.zip was not added.')
      expect(target()).toHaveFocus()
    },
  )

  describe('refusals', () => {
    it('refuses a file of the wrong kind: no onChange, the sentence in a live region', async () => {
      const onChange = vi.fn()
      render(<Harness onChange={onChange} />)
      await userEvent
        .setup({ applyAccept: false })
        .upload(hiddenInput(), makeFile('portfolio.zip', 'application/zip'))
      expect(onChange).not.toHaveBeenCalled()
      expect(status()).toHaveTextContent('portfolio.zip was not added.')
      expect(zone()).toHaveAttribute('aria-invalid', 'true')
      expect(zone()).toHaveAccessibleDescription(`portfolio.zip was not added. ${HINT}`)
    })

    it('refuses a file over maxFileSize', async () => {
      const onChange = vi.fn()
      render(<Harness onChange={onChange} />)
      await userEvent.setup().upload(hiddenInput(), makeFile('big.pdf', 'application/pdf', MAX + 1))
      expect(onChange).not.toHaveBeenCalled()
      expect(status()).toHaveTextContent('big.pdf was not added.')
    })

    it('refuses two files dropped at once at maxFiles 1, and counts them', async () => {
      const onChange = vi.fn()
      render(<Harness onChange={onChange} />)
      await drop(zone(), [makeFile('a.pdf'), makeFile('b.pdf')])
      expect(onChange).not.toHaveBeenCalled()
      expect(status()).toHaveTextContent('2 files were not added.')
      expect(screen.queryByRole('listitem')).not.toBeInTheDocument()
    })

    it('says the sentence labels.refused gives, with the names', async () => {
      render(
        <Harness
          labels={{
            refused: (names) => `${names.join(', ')} was not added: use one PDF or Word file.`,
          }}
        />,
      )
      await userEvent
        .setup({ applyAccept: false })
        .upload(hiddenInput(), makeFile('portfolio.zip', 'application/zip'))
      expect(status()).toHaveTextContent('portfolio.zip was not added: use one PDF or Word file.')
    })

    it('keeps the chosen file when a refused one is picked through Replace', async () => {
      const onChange = vi.fn()
      render(<Harness onChange={onChange} initial={[makeFile('cv.pdf')]} />)
      await userEvent
        .setup({ applyAccept: false })
        .upload(hiddenInput(), makeFile('portfolio.zip', 'application/zip'))
      expect(onChange).not.toHaveBeenCalled()
      expect(screen.getByRole('listitem')).toHaveTextContent('cv.pdf')
      expect(status()).toHaveTextContent('portfolio.zip was not added.')
      expect(screen.getByRole('button', { name: 'Replace' })).toHaveAccessibleDescription(
        `cv.pdf portfolio.zip was not added. ${HINT}`,
      )
    })

    it('takes the good file of a mixed drop and says nothing about the rest', async () => {
      const onChange = vi.fn()
      render(<Harness onChange={onChange} />)
      const good = makeFile('cv.pdf')
      await drop(zone(), [good, makeFile('portfolio.zip', 'application/zip')])
      expect(onChange).toHaveBeenCalledTimes(1)
      expect(onChange).toHaveBeenCalledWith([good])
      expect(status()).toBeEmptyDOMElement()
    })

    it('says nothing and changes nothing when the chosen file is picked again', async () => {
      const onChange = vi.fn()
      const cv = makeFile('cv.pdf')
      render(<Harness onChange={onChange} initial={[cv]} />)
      await userEvent.setup().upload(hiddenInput(), makeFile('cv.pdf'))
      expect(onChange).not.toHaveBeenCalled()
      expect(status()).toBeEmptyDOMElement()
      expect(screen.getByRole('listitem')).toHaveTextContent('cv.pdf')
    })

    it('refuses the same file again after the refusal was cleared', async () => {
      // Zag reports its refused list only when it changes; a removal leaves that list alone.
      const user = userEvent.setup({ applyAccept: false })
      render(<Harness initial={[makeFile('cv.pdf')]} />)
      await user.upload(hiddenInput(), makeFile('a.zip', 'application/zip'))
      expect(status()).toHaveTextContent('a.zip was not added.')
      await user.click(screen.getByRole('button', { name: 'Remove cv.pdf' }))
      expect(status()).toBeEmptyDOMElement()
      await user.upload(hiddenInput(), makeFile('a.zip', 'application/zip'))
      expect(status()).toHaveTextContent('a.zip was not added.')
    })

    it('clears the refusal when a file is accepted', async () => {
      const user = userEvent.setup({ applyAccept: false })
      render(<Harness />)
      await user.upload(hiddenInput(), makeFile('a.zip', 'application/zip'))
      expect(status()).toHaveTextContent('a.zip was not added.')
      await user.upload(hiddenInput(), makeFile('cv.pdf'))
      expect(status()).toBeEmptyDOMElement()
      expect(screen.getByRole('listitem')).toHaveTextContent('cv.pdf')
    })

    it('clears the refusal when the chosen file is removed', async () => {
      const user = userEvent.setup({ applyAccept: false })
      render(<Harness initial={[makeFile('cv.pdf')]} />)
      await user.upload(hiddenInput(), makeFile('a.zip', 'application/zip'))
      expect(status()).toHaveTextContent('a.zip was not added.')
      await user.click(screen.getByRole('button', { name: 'Remove cv.pdf' }))
      expect(status()).toBeEmptyDOMElement()
      expect(zone()).not.toHaveAttribute('aria-invalid')
    })
  })

  describe('several files', () => {
    it('adds files up to maxFiles, a row each with no Replace, and refuses one more', async () => {
      const onChange = vi.fn()
      const user = userEvent.setup()
      render(<Harness onChange={onChange} maxFiles={3} />)
      const [a, b, c] = [makeFile('a.pdf'), makeFile('b.pdf'), makeFile('c.pdf')]
      await user.upload(hiddenInput(), [a, b])
      expect(onChange).toHaveBeenLastCalledWith([a, b])
      // Under the limit the zone stays, for more.
      expect(zone()).toBeInTheDocument()
      await user.upload(hiddenInput(), c)
      expect(onChange).toHaveBeenLastCalledWith([a, b, c])
      expect(screen.getAllByRole('listitem')).toHaveLength(3)
      expect(screen.queryByRole('button', { name: 'Replace' })).not.toBeInTheDocument()
      expect(queryZone()).not.toBeInTheDocument()
      expect(screen.getByText(HINT)).toBeInTheDocument()

      await user.upload(hiddenInput(), makeFile('d.pdf'))
      expect(onChange).toHaveBeenCalledTimes(2)
      expect(status()).toHaveTextContent('d.pdf was not added.')
      expect(screen.getAllByRole('listitem')).toHaveLength(3)
    })

    it('removes one file of several and focuses the zone', async () => {
      const onChange = vi.fn()
      const [a, b] = [makeFile('a.pdf'), makeFile('b.pdf')]
      render(<Harness onChange={onChange} maxFiles={3} initial={[a, b]} />)
      await userEvent.setup().click(screen.getByRole('button', { name: 'Remove a.pdf' }))
      expect(onChange).toHaveBeenCalledWith([b])
      expect(screen.getAllByRole('listitem')).toHaveLength(1)
      expect(zone()).toHaveFocus()
    })
  })

  describe('as a form field', () => {
    it("shows the form's error under the field, as the zone's description, and marks the zone invalid", () => {
      render(<Harness error="Attach your CV." />)
      expect(status()).toHaveTextContent('Attach your CV.')
      expect(zone()).toHaveAttribute('aria-invalid', 'true')
      expect(zone()).toHaveAttribute('data-invalid')
      expect(zone()).toHaveAccessibleDescription(`Attach your CV. ${HINT}`)
    })

    it("shows a refusal in the error's place while it lasts", async () => {
      render(<Harness error="Attach your CV." />)
      await userEvent
        .setup({ applyAccept: false })
        .upload(hiddenInput(), makeFile('a.zip', 'application/zip'))
      expect(status()).toHaveTextContent('a.zip was not added.')
      expect(status()).not.toHaveTextContent('Attach your CV.')
    })

    it('shows the required asterisk', () => {
      render(<Harness required />)
      expect(screen.getByText('CV', { selector: 'label' })).toHaveTextContent('CV*')
    })

    it('renders from value alone, including a reset to []', () => {
      const onChange = vi.fn()
      const props = { label: 'CV', accept: ACCEPT, maxFileSize: MAX, onChange }
      const { rerender } = render(<FileField {...props} value={[makeFile('cv.pdf')]} />)
      expect(screen.getByRole('listitem')).toHaveTextContent('cv.pdf')
      rerender(<FileField {...props} value={[]} />)
      expect(screen.queryByRole('listitem')).not.toBeInTheDocument()
      expect(zone()).toBeInTheDocument()
      expect(onChange).not.toHaveBeenCalled()
    })

    it('forwards its ref to the zone, and to Replace once a file is chosen', () => {
      const ref = createRef<HTMLElement>()
      const props = { label: 'CV', accept: ACCEPT, maxFileSize: MAX, onChange: () => {} }
      const { rerender } = render(<FileField ref={ref} {...props} value={[]} />)
      expect(ref.current).toBe(zone())
      rerender(<FileField ref={ref} {...props} value={[makeFile('cv.pdf')]} />)
      expect(ref.current).toBe(screen.getByRole('button', { name: 'Replace' }))
    })

    it('puts the ref back on the zone after a removal', async () => {
      const ref = createRef<HTMLElement>()
      render(<Harness fieldRef={ref} initial={[makeFile('cv.pdf')]} />)
      expect(ref.current).toBe(screen.getByRole('button', { name: 'Replace' }))
      await userEvent.setup().click(screen.getByRole('button', { name: 'Remove cv.pdf' }))
      expect(ref.current).toBe(zone())
    })

    it('puts the ref on the first row’s remove control at the limit of several files', () => {
      const ref = createRef<HTMLElement>()
      const files = [makeFile('a.pdf'), makeFile('b.pdf'), makeFile('c.pdf')]
      const { unmount } = render(
        <Harness fieldRef={ref} maxFiles={3} initial={files.slice(0, 2)} />,
      )
      expect(ref.current).toBe(zone())
      unmount()
      render(<Harness fieldRef={ref} maxFiles={3} initial={files} />)
      expect(ref.current).toBe(screen.getByRole('button', { name: 'Remove a.pdf' }))
    })

    it('puts name on the hidden input', () => {
      render(<Harness name="cv" />)
      expect(hiddenInput()).toHaveAttribute('name', 'cv')
    })
  })

  describe('a drop outside the zone', () => {
    it('is default-prevented beside the field, so the browser never opens the file in the page’s place', () => {
      // Zag's document guard (`preventDocumentDrop`, on by default) while a field is mounted.
      render(<Harness />)
      const over = createEvent.dragOver(document.body, { dataTransfer: transfer([]) })
      fireEvent(document.body, over)
      expect(over.defaultPrevented).toBe(true)
      const dropped = createEvent.drop(document.body, {
        dataTransfer: transfer([makeFile('cv.pdf')]),
      })
      fireEvent(document.body, dropped)
      expect(dropped.defaultPrevented).toBe(true)
    })

    it('is default-prevented on the chosen file’s row, so the browser never opens the file', () => {
      render(<Harness initial={[makeFile('cv.pdf')]} />)
      const row = screen.getByRole('listitem')
      const over = createEvent.dragOver(row, { dataTransfer: transfer([]) })
      fireEvent(row, over)
      expect(over.defaultPrevented).toBe(true)
      const dropped = createEvent.drop(row, { dataTransfer: transfer([]) })
      fireEvent(row, dropped)
      expect(dropped.defaultPrevented).toBe(true)
    })

    it('replaces the chosen file by the same rules as a pick', async () => {
      const onChange = vi.fn()
      render(<Harness onChange={onChange} initial={[makeFile('old.pdf')]} />)
      await drop(screen.getByRole('listitem'), [makeFile('portfolio.zip', 'application/zip')])
      expect(onChange).not.toHaveBeenCalled()
      expect(status()).toHaveTextContent('portfolio.zip was not added.')
      const next = makeFile('new.pdf')
      await drop(screen.getByRole('listitem'), [next])
      expect(onChange).toHaveBeenCalledTimes(1)
      expect(onChange).toHaveBeenCalledWith([next])
      expect(screen.getByRole('listitem')).toHaveTextContent('new.pdf')
      expect(status()).toBeEmptyDOMElement()
    })
  })
})
