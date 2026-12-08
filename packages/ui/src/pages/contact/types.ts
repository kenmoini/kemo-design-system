import type { ReactNode } from 'react'
import type { ContactLabels } from './content'
import type { ContactValues } from './schemas'

/** One thing a visitor can write about. Choosing it changes the reply sentence and the note. */
export interface ContactTopic {
  /** The value sent as `topic`. */
  id: string
  label: string
  /** A short line under the label on its radio card (the select shows the label only). */
  description?: string
  /** A whole sentence, with its full stop, beside the Send button and in the confirmation. */
  reply: string
  /** Shown under the topic control while this topic is chosen. */
  note?: ReactNode
}

export interface ContactFormProps {
  /**
   * The topics to choose from; with none there is no topic control and `topic` is sent as `''`.
   * One is always chosen: if the list changes and no longer holds the chosen topic, the first is
   * chosen. (`defaultTopic` is read on mount only, so it does not pick again.)
   */
  topics: ContactTopic[]
  /** `cards`: a radio card group. `select`: a select. */
  topicControl: 'cards' | 'select'
  /**
   * The topic chosen at first, when it names one of `topics`; otherwise the first. Read on mount
   * only: changing it later does not move the choice.
   */
  defaultTopic?: string
  /**
   * Receives the trimmed values. Resolve to show the confirmation; reject to keep everything typed
   * and show the error's message (or `labels.failed` when it has none).
   */
  onSubmit: (values: ContactValues) => void | Promise<void>
  labels?: Partial<ContactLabels>
}
