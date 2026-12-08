import { z } from 'zod'
import { emailSchema } from '../../lib/email-schema'
import { formatCount } from '../../lib/format-count'

/** The longest message the form sends, in characters, counted without surrounding spaces. */
export const CONTACT_MESSAGE_MAX = 2000

/**
 * The contact form's rules. Every text is trimmed first, so a field of spaces is empty and the
 * parsed values are the trimmed ones. The messages are fixed here, not in `contactLabels`.
 */
export const contactSchema = z.object({
  topic: z.string(),
  name: z.string().trim().min(1, 'Enter your name.'),
  email: z.string().trim().pipe(emailSchema),
  company: z.string().trim(),
  message: z
    .string()
    .trim()
    .min(1, 'Write a message.')
    .max(
      CONTACT_MESSAGE_MAX,
      `Keep the message under ${formatCount(CONTACT_MESSAGE_MAX)} characters.`,
    ),
})

export type ContactValues = z.infer<typeof contactSchema>
