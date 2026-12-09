import { describe, expect, expectTypeOf, it } from 'vitest'
import type { z } from 'zod'
import {
  CAREERS_CV_MAX_BYTES,
  CAREERS_NOTE_MAX,
  careersApplySchema,
  type CareersApplyValues,
} from './schemas'

const cv = new File(['%PDF-1.7'], 'priya-raman-cv.pdf', { type: 'application/pdf' })

/** What the form holds: the CV as a list of (at most) one file. */
const valid = {
  name: 'Priya Raman',
  email: 'priya@northwind.example',
  location: 'Lisbon, Portugal',
  link: '',
  cv: [cv],
  note: '',
}

type Held = typeof valid

const parse = (values: Partial<Held>) => careersApplySchema.safeParse({ ...valid, ...values })

/** The messages of a failed parse, by field. */
function errorsOf(values: Partial<Held>) {
  const result = parse(values)
  if (result.success) return {}
  return Object.fromEntries(result.error.issues.map((issue) => [issue.path[0], issue.message]))
}

/** The link a successful parse gives back. */
function linkOf(link: string) {
  const result = parse({ link })
  expect(result.success).toBe(true)
  return result.success ? result.data.link : undefined
}

const LINK_MESSAGE = 'Enter a web address, such as https://github.com/you.'

describe('careersApplySchema', () => {
  it('takes a CV up to 5 MB and a note up to 2,000 characters', () => {
    expect(CAREERS_CV_MAX_BYTES).toBe(5 * 1024 * 1024)
    expect(CAREERS_NOTE_MAX).toBe(2000)
  })

  it('accepts a complete application and gives back the one file, the same object', () => {
    const result = parse({})
    expect(result.success && result.data).toEqual({ ...valid, cv })
    expect(result.success && result.data.cv).toBe(cv)
  })

  it('asks for a name, and a name of only spaces is empty', () => {
    expect(errorsOf({ name: '' })).toEqual({ name: 'Enter your name.' })
    expect(errorsOf({ name: '   ' })).toEqual({ name: 'Enter your name.' })
  })

  it('asks for a valid email address, an empty one included', () => {
    expect(errorsOf({ email: 'priya@kemo' })).toEqual({ email: 'Enter a valid email address.' })
    expect(errorsOf({ email: '' })).toEqual({ email: 'Enter a valid email address.' })
    expect(errorsOf({ email: '   ' })).toEqual({ email: 'Enter a valid email address.' })
  })

  it('asks where the applicant is based, and only spaces is empty', () => {
    expect(errorsOf({ location: '' })).toEqual({ location: 'Say where you are based.' })
    expect(errorsOf({ location: ' \t ' })).toEqual({ location: 'Say where you are based.' })
  })

  it('asks for a CV: no file is refused', () => {
    expect(errorsOf({ cv: [] })).toEqual({ cv: 'Attach your CV.' })
  })

  it('lets the link be empty, and a link of only spaces is empty', () => {
    expect(linkOf('')).toBe('')
    expect(linkOf('   ')).toBe('')
  })

  it('puts https:// in front of a link without a scheme', () => {
    expect(linkOf('github.com/priya')).toBe('https://github.com/priya')
    expect(linkOf('  linkedin.com/in/priya-raman ')).toBe('https://linkedin.com/in/priya-raman')
    expect(linkOf('priya.dev')).toBe('https://priya.dev')
  })

  it('takes a host whose last label has a letter, however many labels it has', () => {
    expect(linkOf('github.com')).toBe('https://github.com')
    expect(linkOf('example.co.uk/priya')).toBe('https://example.co.uk/priya')
    expect(linkOf('sub.example.io')).toBe('https://sub.example.io')
    expect(linkOf('https://123.example.com')).toBe('https://123.example.com')
  })

  it('drops leading slashes before it puts the scheme in front', () => {
    expect(linkOf('//github.com/priya')).toBe('https://github.com/priya')
    expect(linkOf('/github.com/priya')).toBe('https://github.com/priya')
  })

  it('writes the scheme of a link that has one in lower case, and keeps the rest as typed', () => {
    expect(linkOf('HTTPS://GitHub.com/priya')).toBe('https://GitHub.com/priya')
    expect(linkOf('Http://Example.com')).toBe('http://Example.com')
  })

  it('keeps a link that starts with http:// or https://', () => {
    expect(linkOf('http://example.com')).toBe('http://example.com')
    expect(linkOf('https://github.com/priya')).toBe('https://github.com/priya')
    expect(linkOf(' https://priya.dev/work ')).toBe('https://priya.dev/work')
  })

  it.each([
    'not a link',
    'https://',
    'http://',
    'ftp://example.com/cv.pdf',
    'localhost',
    'https://localhost:3000',
    // An email address typed in the link field: as a web address it would name a user.
    'priya@northwind.example',
    'mailto:priya@northwind.example',
    'javascript:alert(1)',
    '///',
    // A space inside is not part of an address, though a browser would encode it.
    'github.com/priya raman',
    'https://github.com/priya raman',
    // A host that ends in a number is an IPv4 address to the URL parser (`1.2` is 1.0.0.2).
    '1.2',
    '1.2.3',
    '999',
    '10.0.0.1',
    'https://1.2',
    'http://10.0.0.1/cv',
    // Letters in the typed last label, and still a number to the parser.
    '1.0xff',
  ])('refuses %j as a link', (link) => {
    expect(errorsOf({ link })).toEqual({ link: LINK_MESSAGE })
  })

  it('lets the note be empty, takes 2,000 characters and refuses 2,001', () => {
    expect(parse({ note: '' }).success).toBe(true)
    expect(parse({ note: 'a'.repeat(2000) }).success).toBe(true)
    expect(errorsOf({ note: 'a'.repeat(2001) })).toEqual({
      note: 'Keep the note under 2,000 characters.',
    })
  })

  it('applies the note limit to the trimmed note', () => {
    expect(parse({ note: `  ${'a'.repeat(2000)}  ` }).success).toBe(true)
  })

  it('gives back the trimmed values', () => {
    const result = parse({
      name: '  Priya Raman ',
      email: ' priya@northwind.example  ',
      location: '\n Lisbon, Portugal ',
      note: '  I ran the job scheduler at Northwind.  ',
    })
    expect(result.success && result.data).toEqual({
      ...valid,
      cv,
      note: 'I ran the job scheduler at Northwind.',
    })
  })

  it('reports every field in error at once, each with its own message', () => {
    expect(
      errorsOf({
        name: '',
        email: 'priya',
        location: '',
        link: 'not a link',
        cv: [],
        note: 'a'.repeat(2001),
      }),
    ).toEqual({
      name: 'Enter your name.',
      email: 'Enter a valid email address.',
      location: 'Say where you are based.',
      link: LINK_MESSAGE,
      cv: 'Attach your CV.',
      note: 'Keep the note under 2,000 characters.',
    })
  })

  it('holds the CV as a list of files and sends one file', () => {
    expectTypeOf<z.input<typeof careersApplySchema>>().toEqualTypeOf<{
      name: string
      email: string
      location: string
      link: string
      cv: File[]
      note: string
    }>()
    expectTypeOf<CareersApplyValues>().toEqualTypeOf<{
      name: string
      email: string
      location: string
      link: string
      cv: File
      note: string
    }>()
  })
})
