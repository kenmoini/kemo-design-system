import { z } from 'zod'
import { emailSchema } from '../../lib/email-schema'
import { formatCount } from '../../lib/format-count'

/** The largest CV the apply form takes, in bytes (5 MB). The file field refuses a larger one. */
export const CAREERS_CV_MAX_BYTES = 5 * 1024 * 1024

/** The longest note the apply form sends, in characters, counted without surrounding spaces. */
export const CAREERS_NOTE_MAX = 2000

/** A scheme and `//` ("https://", "ftp://"): a link that starts with one is checked as typed. */
const startsWithScheme = (value: string) => /^[a-z][a-z\d+.-]*:\/\//i.test(value)

/**
 * An http or https address whose host has a dot with something on each side, and no user name or
 * password (an email address typed in the link field would otherwise read as one).
 */
function isWebAddress(value: string) {
  let url: URL
  try {
    url = new URL(value)
  } catch {
    return false
  }
  return (
    (url.protocol === 'https:' || url.protocol === 'http:') &&
    /[^.]\.[^.]/.test(url.hostname) &&
    url.username === '' &&
    url.password === ''
  )
}

/**
 * The apply form's rules. Every text is trimmed first, so a field of spaces is empty and the parsed
 * values are the trimmed ones. The link may be empty; otherwise a link without a scheme gets
 * `https://` in front before it is checked, and what is sent is that address. The form holds the
 * CV as a list of files (its file field's value) and the parsed values carry the one file. The
 * file's kind and size are the file field's to judge. The messages are fixed here, not in
 * `careersApplyLabels`.
 */
export const careersApplySchema = z.object({
  name: z.string().trim().min(1, 'Enter your name.'),
  email: z.string().trim().pipe(emailSchema),
  location: z.string().trim().min(1, 'Say where you are based.'),
  link: z
    .string()
    .trim()
    .overwrite((value) => (value === '' || startsWithScheme(value) ? value : `https://${value}`))
    .refine(
      (value) => value === '' || isWebAddress(value),
      'Enter a web address, such as https://github.com/you.',
    ),
  cv: z
    .array(z.file())
    .min(1, 'Attach your CV.')
    .transform((files) => files[0]!),
  note: z
    .string()
    .trim()
    .max(CAREERS_NOTE_MAX, `Keep the note under ${formatCount(CAREERS_NOTE_MAX)} characters.`),
})

/** What the form holds while it is filled in: the CV as its file field's list. */
export type CareersApplyInput = z.input<typeof careersApplySchema>

/** What the host's `onSubmit` receives: trimmed text, the link empty or a full address, a file. */
export type CareersApplyValues = z.output<typeof careersApplySchema>
