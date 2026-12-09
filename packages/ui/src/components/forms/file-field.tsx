'use client'
import { type FileUploadFileRejection, useFileUpload } from '@ark-ui/react/file-upload'
import { FileIcon, XIcon } from 'lucide-react'
import {
  type ForwardedRef,
  forwardRef,
  type ReactNode,
  useCallback,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from 'react'
import { css, cx } from '../../../styled-system/css'
import { Button, Field, FileUpload, IconButton } from '../ui'

export interface FileFieldLabels {
  /** The zone's accessible name; by default the field's `label`. */
  zone: string
  /** The zone's words from `md`, before `browse`: "Drop a file here or". */
  drop: string
  browse: string
  /** The zone's words below `md`, where nothing is dropped. */
  choose: string
  /** The chosen file's control that opens the picker again (`maxFiles` 1). */
  replace: string
  /** A chosen file's remove control. */
  remove: (name: string) => string
  /** The sentence under the field when a drop or a pick brought no usable file. */
  refused: (names: string[]) => string
}

/** The field's default words; `zone` defaults to the field's `label`. */
export const fileFieldLabels: Omit<FileFieldLabels, 'zone'> = {
  drop: 'Drop a file here or',
  browse: 'browse',
  choose: 'Choose a file',
  replace: 'Replace',
  remove: (name) => `Remove ${name}`,
  refused: (names) =>
    names.length === 1 ? `${names[0]} was not added.` : `${names.length} files were not added.`,
}

export interface FileFieldProps {
  label: string
  /** The chosen files: the field draws from this alone. */
  value: File[]
  /** The next list of chosen files, once per accepted drop, pick or removal. */
  onChange: (files: File[]) => void
  /** A media type to its extensions, as Park's `FileUpload` takes it. A file matches by either. */
  accept: Record<string, string[]>
  /** In bytes. */
  maxFileSize: number
  /** Default 1: a chosen file is replaced. With more, files are added up to the limit. */
  maxFiles?: number
  /** The rule, drawn in the zone and under the chosen files. */
  hint?: ReactNode
  /** The form's error. */
  error?: string
  required?: boolean
  labels?: Partial<FileFieldLabels>
  /** Goes to the hidden file input, so the field can take part in a native form. */
  name?: string
}

/** One drop or pick as Zag reports it: the next accepted list when it changed, and the refused files. */
interface Report {
  next?: File[]
  refused: FileUploadFileRejection[]
}

const root = css({ gap: '1.5' })

// Park's recipe draws a tall zone (`minHeight: xs`) with a 2px border; the form's zone is compact:
// two centred lines, about twice an input's height.
const zone = css({
  minH: '0',
  px: '4',
  py: '5',
  borderWidth: '1px',
  borderColor: 'gray.8',
  color: 'fg.default',
  textStyle: 'md',
  textAlign: 'center',
  cursor: 'pointer',
  // A utility colour beats the recipe's dragging colour, so it is restated.
  _dragging: { borderColor: 'colorPalette.solid.bg' },
  _invalid: { borderColor: 'error', focusRingColor: 'error' },
})
const wideWords = css({ display: { mdDown: 'none' } })
const narrowWords = css({ display: { md: 'none' } })
const linkWords = css({
  fontWeight: 'medium',
  textDecoration: 'underline',
  textUnderlineOffset: '2px',
})
const zoneHint = css({ textStyle: 'sm', color: 'fg.muted', mt: '0.5' })

const rows = css({ gap: '2' })
const row = css({
  alignItems: 'center',
  gap: '3',
  px: '3',
  py: '2.5',
  borderColor: 'gray.outline.border',
  textStyle: 'md',
})
const tile = css({
  display: 'grid',
  placeItems: 'center',
  flexShrink: '0',
  minW: '8',
  h: '8',
  px: '1',
  borderRadius: 'l2',
  bg: 'gray.subtle.bg',
  color: 'fg.muted',
  textStyle: 'xs',
  fontWeight: 'semibold',
  _icon: { boxSize: '4' },
})
const meta = css({ flex: '1', minW: '0' })
const fileName = css({ overflowWrap: 'anywhere' })
const fileSize = css({ textStyle: 'sm' })
const actions = css({ display: 'flex', alignItems: 'center', gap: '1', flexShrink: '0' })
const remove = css({ color: 'fg.muted' })
const rowsHint = css({ textStyle: 'sm', color: 'fg.muted' })

// Always in the DOM, so a sentence appearing in it is announced; it takes no space while empty.
const messageLine = css({ textStyle: 'sm', color: 'error', mt: '1.5', _empty: { mt: '0' } })

/** The tile's word: a short extension in capitals ("PDF"), or null. */
function extensionOf(name: string): string | null {
  const dot = name.lastIndexOf('.')
  const extension = dot > 0 ? name.slice(dot + 1) : ''
  return extension.length > 0 && extension.length <= 4 ? extension.toUpperCase() : null
}

function assignRef<T>(ref: ForwardedRef<T>, node: T | null) {
  if (typeof ref === 'function') ref(node)
  else if (ref) ref.current = node
}

/**
 * A file upload as a form field, over Park's `FileUpload`: a labelled drop zone that is a button for
 * the keyboard, and a row for each chosen file (a tile with the extension, the name, the size, and
 * "Replace" at `maxFiles` 1 and a remove control). `value` is the single source of truth: bind it
 * with react-hook-form's `Controller`. Park's rules decide what is taken (`accept` by media type or
 * extension, `maxFileSize`, `maxFiles`). A drop or a pick that brings no usable file leaves `value`
 * as it is and says so under the field (`labels.refused`), in the place of `error`, until a file is
 * accepted or removed. The ref goes to the control to focus when the field is in error: the zone,
 * or once it has gone the first row's "Replace" (or remove, with several files).
 */
export const FileField = forwardRef<HTMLElement, FileFieldProps>(function FileField(
  {
    label,
    value,
    onChange,
    accept,
    maxFileSize,
    maxFiles = 1,
    hint,
    error,
    required,
    labels,
    name,
  },
  ref,
) {
  const words: FileFieldLabels = { ...fileFieldLabels, ...labels, zone: labels?.zone ?? label }
  const inputId = useId()
  const hintId = useId()
  const messageId = useId()
  const [refusal, setRefusal] = useState<string | null>(null)
  const message = refusal ?? error ?? ''
  const invalid = message !== ''
  const zoneShown = value.length < maxFiles
  const describedBy =
    [invalid ? messageId : null, hint ? hintId : null].filter(Boolean).join(' ') || undefined

  const zoneRef = useRef<HTMLDivElement | null>(null)
  const rowControlRef = useRef<HTMLButtonElement | null>(null)
  const setZone = useCallback(
    (node: HTMLDivElement | null) => {
      zoneRef.current = node
      assignRef(ref, node)
    },
    [ref],
  )
  const setRowControl = useCallback(
    (node: HTMLButtonElement | null) => {
      rowControlRef.current = node
      assignRef(ref, node)
    },
    [ref],
  )

  // Where focus goes once the parent has drawn the next `value`: back to the zone after a removal,
  // or to the chosen file's row when an accepted file took away the zone that had focus.
  const focusNext = useRef<'zone' | 'row' | null>(null)
  useLayoutEffect(() => {
    const target = focusNext.current
    focusNext.current = null
    if (target === 'zone') zoneRef.current?.focus()
    else if (target === 'row' && !zoneRef.current) rowControlRef.current?.focus()
  }, [value])

  // Zag reports one drop or pick through up to two calls in a row, in the same task: the next
  // accepted list (only when it changed), then the refused files. They are gathered and the drop
  // settled once, after both, so a drop that brought a usable file says nothing about the rest.
  const report = useRef<Report | null>(null)
  const settle = () => {
    const settled = report.current
    report.current = null
    if (!settled) return
    // Zag reports its refused list only when it changes: emptying it lets the next drop of the
    // same file be reported again.
    upload.clearRejectedFiles()
    if (settled.next) {
      if (zoneRef.current && zoneRef.current === document.activeElement) focusNext.current = 'row'
      setRefusal(null)
      onChange(settled.next)
      return
    }
    // A file already chosen comes back as FILE_EXISTS: picking it again is not a refusal.
    const names = settled.refused
      .filter((rejection) => !rejection.errors.includes('FILE_EXISTS'))
      .map((rejection) => rejection.file.name)
    if (names.length > 0) setRefusal(words.refused(names))
  }
  const gather = (part: Partial<Report>) => {
    if (!report.current) {
      report.current = { refused: [] }
      queueMicrotask(settle)
    }
    if (part.next) report.current.next = part.next
    if (part.refused) report.current.refused.push(...part.refused)
  }

  const upload = useFileUpload({
    ids: { hiddenInput: inputId },
    accept,
    maxFiles,
    maxFileSize,
    name,
    required,
    invalid,
    // Controlled: the machine judges a drop against `value` (a duplicate, one too many) and
    // reports the next list, which reaches the machine again only through the parent.
    acceptedFiles: value,
    translations: { dropzone: words.zone, deleteFile: (file) => words.remove(file.name) },
    onFileAccept: (details) => gather({ next: details.files }),
    onFileReject: (details) => {
      if (details.files.length > 0) gather({ refused: details.files })
    },
  })

  return (
    <Field.Root invalid={invalid} required={required} ids={{ control: inputId }}>
      <Field.Label>
        {label}
        <Field.RequiredIndicator />
      </Field.Label>
      <div>
        <FileUpload.RootProvider
          value={upload}
          className={root}
          // Zag takes drops only on the zone, and its document guard lets a drop inside the root
          // through, so the browser would open a file dropped on a chosen file's row: take it
          // here instead, by the same rules as a pick.
          onDragOver={(event) => event.preventDefault()}
          onDrop={(event) => {
            event.preventDefault()
            upload.setClipboardFiles(event.dataTransfer)
          }}
        >
          <FileUpload.HiddenInput />
          {zoneShown ? (
            <FileUpload.Dropzone
              ref={setZone}
              className={zone}
              aria-invalid={invalid || undefined}
              aria-describedby={describedBy}
            >
              <span className={wideWords}>
                {words.drop} <span className={linkWords}>{words.browse}</span>
              </span>
              <span className={cx(narrowWords, linkWords)}>{words.choose}</span>
              {hint ? (
                <span id={hintId} className={zoneHint}>
                  {hint}
                </span>
              ) : null}
            </FileUpload.Dropzone>
          ) : null}
          {value.length > 0 ? (
            <FileUpload.ItemGroup className={rows}>
              {value.map((file, index) => {
                const takesRef = !zoneShown && index === 0
                const extension = extensionOf(file.name)
                return (
                  // Keyed by position: a replaced file keeps its row, so focus stays on "Replace".
                  <FileUpload.Item key={index} file={file} className={row}>
                    <span className={tile} aria-hidden="true">
                      {extension ?? <FileIcon />}
                    </span>
                    <div className={meta}>
                      <FileUpload.ItemName className={fileName} />
                      {/* Park's size from 1 kB ("184 kB"); below that it would say "13 byte". */}
                      <FileUpload.ItemSizeText className={fileSize}>
                        {file.size < 1000 ? `${file.size} B` : undefined}
                      </FileUpload.ItemSizeText>
                    </div>
                    <div className={actions}>
                      {maxFiles === 1 ? (
                        <FileUpload.Trigger
                          ref={takesRef ? setRowControl : undefined}
                          asChild
                          aria-describedby={describedBy}
                        >
                          <Button variant="plain" size="xs">
                            {words.replace}
                          </Button>
                        </FileUpload.Trigger>
                      ) : null}
                      <FileUpload.ItemDeleteTrigger
                        ref={takesRef && maxFiles > 1 ? setRowControl : undefined}
                        asChild
                        aria-describedby={maxFiles > 1 ? describedBy : undefined}
                        onClick={() => {
                          focusNext.current = 'zone'
                        }}
                      >
                        <IconButton variant="plain" size="xs" className={remove}>
                          <XIcon />
                        </IconButton>
                      </FileUpload.ItemDeleteTrigger>
                    </div>
                  </FileUpload.Item>
                )
              })}
            </FileUpload.ItemGroup>
          ) : null}
          {hint && !zoneShown ? (
            <p id={hintId} className={rowsHint}>
              {hint}
            </p>
          ) : null}
        </FileUpload.RootProvider>
        <div id={messageId} role="status" className={messageLine}>
          {message}
        </div>
      </div>
    </Field.Root>
  )
})
