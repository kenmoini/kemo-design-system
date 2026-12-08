import { describe, expect, it } from 'vitest'
import { CONTACT_MESSAGE_MAX, contactSchema } from './schemas'

const valid = {
  topic: 'sales',
  name: 'Priya Raman',
  email: 'priya@northwind.example',
  company: 'Northwind',
  message: 'We run forty services and want to move them next quarter.',
}

const parse = (values: Partial<typeof valid>) => contactSchema.safeParse({ ...valid, ...values })

/** The messages of a failed parse, by field. */
function errorsOf(values: Partial<typeof valid>) {
  const result = parse(values)
  if (result.success) return {}
  return Object.fromEntries(result.error.issues.map((issue) => [issue.path[0], issue.message]))
}

describe('contactSchema', () => {
  it('accepts a complete message', () => {
    expect(parse({}).success).toBe(true)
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

  it('parses an email with surrounding spaces as the trimmed address', () => {
    const result = parse({ email: '  priya@northwind.example  ' })
    expect(result.success && result.data.email).toBe('priya@northwind.example')
  })

  it('asks for a message, and a message of only spaces is empty', () => {
    expect(errorsOf({ message: '' })).toEqual({ message: 'Write a message.' })
    expect(errorsOf({ message: ' \n\t ' })).toEqual({ message: 'Write a message.' })
  })

  it('takes a message of exactly 2,000 characters and refuses 2,001', () => {
    expect(CONTACT_MESSAGE_MAX).toBe(2000)
    expect(parse({ message: 'a'.repeat(2000) }).success).toBe(true)
    expect(errorsOf({ message: 'a'.repeat(2001) })).toEqual({
      message: 'Keep the message under 2,000 characters.',
    })
  })

  it('applies the limit to the trimmed message', () => {
    expect(parse({ message: `  ${'a'.repeat(2000)}  ` }).success).toBe(true)
  })

  it('lets the company be empty', () => {
    expect(parse({ company: '' }).success).toBe(true)
    expect(parse({ company: '   ' }).success).toBe(true)
  })

  it('takes any topic, the empty one included', () => {
    expect(parse({ topic: '' }).success).toBe(true)
    expect(parse({ topic: 'anything' }).success).toBe(true)
  })

  it('gives back the trimmed values', () => {
    const result = parse({
      name: '  Priya Raman ',
      company: ' Northwind  ',
      message: '\n We run forty services. \n',
    })
    expect(result.success && result.data).toEqual({
      ...valid,
      name: 'Priya Raman',
      company: 'Northwind',
      message: 'We run forty services.',
    })
  })
})
