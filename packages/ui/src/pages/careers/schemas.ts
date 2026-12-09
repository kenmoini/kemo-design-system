import { z } from 'zod'
import { emailSchema } from '../../lib/email-schema'
import { formatCount } from '../../lib/format-count'

/** The largest CV the apply form takes, in bytes (5 MB). The file field refuses a larger one. */
export const CAREERS_CV_MAX_BYTES = 5 * 1024 * 1024

/** The longest note the apply form sends, in characters, counted without surrounding spaces. */
export const CAREERS_NOTE_MAX = 2000

/** A scheme and `//` at the start of a link ("https://", "FTP://"). */
const SCHEME = /^[a-z][a-z\d+.-]*:\/\//i

/**
 * The link as it is checked and sent: empty stays empty; a scheme is written in lower case and the
 * rest kept as typed; without one, leading slashes go and `https://` is put in front.
 */
function withScheme(value: string) {
  if (value === '') return value
  const scheme = SCHEME.exec(value)?.[0]
  if (scheme) return scheme.toLowerCase() + value.slice(scheme.length)
  return `https://${value.replace(/^\/+/, '')}`
}

/**
 * A domain name: two labels or more, none empty, the last with a letter in it. The URL parser reads
 * a host that ends in a number as an IPv4 address (`1.2` is `1.0.0.2`, `999` is `0.0.3.231`, and
 * `1.0xff` is `1.0.0.255`), so the parsed host is checked: its last label is then all digits.
 */
function isDomain(hostname: string) {
  const labels = hostname.split('.')
  const last = labels[labels.length - 1] ?? ''
  return labels.length > 1 && labels.every((label) => label !== '') && /[a-z]/i.test(last)
}

/**
 * An http or https address with no space in it, whose host is a domain name (`isDomain`), and with
 * no user name or password (an email address typed in the link field would otherwise read as one).
 */
function isWebAddress(value: string) {
  // The URL parser would encode a space inside the path; an address the visitor typed has none.
  if (/\s/.test(value)) return false
  let url: URL
  try {
    url = new URL(value)
  } catch {
    return false
  }
  return (
    (url.protocol === 'https:' || url.protocol === 'http:') &&
    isDomain(url.hostname) &&
    url.username === '' &&
    url.password === ''
  )
}

/**
 * The apply form's rules. Every text is trimmed first, so a field of spaces is empty and the parsed
 * values are the trimmed ones. The link may be empty; otherwise it is normalised by `withScheme`
 * before it is checked, and what is sent is that address. The form holds the CV as a list of files
 * (its file field's value); only the first is sent, as `cv` (the field holds at most one). The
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
    .overwrite(withScheme)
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
