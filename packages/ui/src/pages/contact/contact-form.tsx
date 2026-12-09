'use client'
import { zodResolver } from '@hookform/resolvers/zod'
import { useEffect, useId, useMemo, useRef, useState } from 'react'
import {
  type Control,
  Controller,
  type UseFormRegisterReturn,
  useForm,
  useWatch,
} from 'react-hook-form'
import { css } from '../../../styled-system/css'
import { Stack, styled } from '../../../styled-system/jsx'
import { FormConfirmation } from '../../components/forms/form-confirmation'
import { FormFailure } from '../../components/forms/form-failure'
import { SelectField, TextareaField, TextField } from '../../components/forms/form-fields'
import { RadioCardField } from '../../components/forms/radio-card-field'
import { useFormSend } from '../../components/forms/use-form-send'
import { Button, Text } from '../../components/ui'
import { type ContactLabels, contactLabels } from './content'
import { CONTACT_MESSAGE_MAX, contactSchema, type ContactValues } from './schemas'
import type { ContactFormProps, ContactTopic } from './types'

/** The count shows under the message from this many characters (trimmed, as the limit counts). */
const COUNT_FROM = 1800

// Name and Work email side by side from `md`, stacked below.
const pair = css({
  display: 'grid',
  gridTemplateColumns: { base: '1fr', md: 'repeat(2, minmax(0, 1fr))' },
  gap: '4',
})

// The reply sentence at the start and Send at the end from `md`; below, the sentence over a
// full-width button. Without a sentence the button still sits at the end.
const footRow = css({
  display: 'flex',
  flexDirection: { base: 'column', md: 'row' },
  alignItems: { base: 'stretch', md: 'center' },
  justifyContent: 'flex-end',
  gap: '3',
})

/** `id` when it names one of `topics`, otherwise the first topic's; `''` without topics. */
function chosenTopicId(topics: ContactTopic[], id?: string) {
  return topics.some((topic) => topic.id === id) ? id! : (topics[0]?.id ?? '')
}

/**
 * The contact form: a topic (radio cards or a select), name, work email, company and message.
 * Nothing is validated until Send; then each field in error says why, focus goes to the first, and
 * fields re-validate as they change. While `onSubmit` is pending the button waits; a rejection
 * keeps everything typed and shows its message in a focused alert at the top; a resolution
 * replaces the form with a confirmation. The form draws no card of its own.
 */
export function ContactForm({
  topics,
  topicControl,
  defaultTopic,
  onSubmit,
  labels,
  'aria-label': label,
  'aria-labelledby': labelledBy,
}: ContactFormProps) {
  const words = { ...contactLabels, ...labels }
  // The next form's starting topic, and whether it takes focus (after "Send another message").
  const [draft, setDraft] = useState(() => ({
    topic: chosenTopicId(topics, defaultTopic),
    focusName: false,
  }))
  const [sent, setSent] = useState<ContactValues | null>(null)

  if (sent) {
    return (
      <ContactSent
        values={sent}
        topic={topics.find((topic) => topic.id === sent.topic)}
        labels={words}
        onSendAnother={() => {
          setDraft({ topic: sent.topic, focusName: true })
          setSent(null)
        }}
      />
    )
  }
  return (
    <ContactFields
      topics={topics}
      topicControl={topicControl}
      startTopic={draft.topic}
      focusName={draft.focusName}
      onSubmit={onSubmit}
      onSent={setSent}
      labels={words}
      label={label}
      labelledBy={labelledBy}
    />
  )
}

interface ContactFieldsProps {
  topics: ContactTopic[]
  topicControl: ContactFormProps['topicControl']
  startTopic: string
  /** Focus Name on mount: the form came back through "Send another message". */
  focusName: boolean
  onSubmit: ContactFormProps['onSubmit']
  onSent: (values: ContactValues) => void
  labels: ContactLabels
  label?: string
  labelledBy?: string
}

/** The form itself; mounted afresh (empty) each time it comes back from the confirmation. */
function ContactFields({
  topics,
  topicControl,
  startTopic,
  focusName,
  onSubmit,
  onSent,
  labels,
  label,
  labelledBy,
}: ContactFieldsProps) {
  const {
    control,
    register,
    handleSubmit,
    setFocus,
    formState: { errors, isSubmitting },
  } = useForm<ContactValues>({
    resolver: zodResolver(contactSchema),
    defaultValues: { topic: startTopic, name: '', email: '', company: '', message: '' },
    mode: 'onSubmit',
    reValidateMode: 'onChange',
  })
  // One topic is always chosen: when the host swaps `topics` for a list without the form's value,
  // the first is shown and sent until the visitor picks another.
  const formTopic = useWatch({ control, name: 'topic' })
  const topicId = chosenTopicId(topics, formTopic)
  const chosen = topics.find((topic) => topic.id === topicId)
  const cardOptions = useMemo(
    () => topics.map(({ id, label, description }) => ({ value: id, label, description })),
    [topics],
  )
  const selectOptions = useMemo(
    () => topics.map(({ id, label }) => ({ value: id, label })),
    [topics],
  )
  const replyId = useId()

  // A screen-reader user arrowing between cards hears each radio, not the group's description, so
  // the note of a card the visitor picks is also put, as plain text, in a polite live region. Only
  // for cards (the select's trigger reads its new note when focus returns to it) and only for the
  // visitor's choice: not on load, and not when the host swaps the list.
  const noteRef = useRef<HTMLSpanElement>(null)
  const announceFor = useRef<string | null>(null)
  const [announcement, setAnnouncement] = useState('')
  useEffect(() => {
    if (announceFor.current !== topicId) return
    announceFor.current = null
    setAnnouncement(noteRef.current?.textContent ?? '')
  }, [topicId])
  const note = chosen?.note ? <span ref={noteRef}>{chosen.note}</span> : undefined

  useEffect(() => {
    if (focusName) setFocus('name')
  }, [focusName, setFocus])

  // The host is given, and the confirmation shown, the values with the topic normalised.
  const normalised = (values: ContactValues) => ({
    ...values,
    topic: chosenTopicId(topics, values.topic),
  })
  const { submit, failure } = useFormSend<ContactValues>({
    handleSubmit,
    onSubmit: (values) => onSubmit(normalised(values)),
    onSent: (values) => onSent(normalised(values)),
    failed: labels.failed,
  })

  return (
    <form noValidate aria-label={label} aria-labelledby={labelledBy} onSubmit={submit}>
      <Stack gap="4">
        {failure ? <FormFailure key={failure.id} message={failure.message} /> : null}
        {topics.length > 0 ? (
          <Controller
            control={control}
            name="topic"
            render={({ field }) =>
              topicControl === 'cards' ? (
                <RadioCardField
                  label={labels.topicCards}
                  options={cardOptions}
                  value={topicId}
                  onChange={(value) => {
                    announceFor.current = value
                    field.onChange(value)
                  }}
                  helper={note}
                />
              ) : (
                <SelectField
                  ref={field.ref}
                  label={labels.topicSelect}
                  options={selectOptions}
                  value={topicId}
                  onChange={field.onChange}
                  onBlur={field.onBlur}
                  helper={note}
                />
              )
            }
          />
        ) : null}
        {/* Out of the flow (visually hidden), so it adds no gap. */}
        <styled.div srOnly aria-live="polite">
          {announcement}
        </styled.div>
        <div className={pair}>
          <TextField
            label={labels.name}
            required
            autoComplete="name"
            error={errors.name?.message}
            {...register('name')}
          />
          <TextField
            label={labels.email}
            type="email"
            required
            autoComplete="email"
            placeholder={labels.emailPlaceholder}
            error={errors.email?.message}
            {...register('email')}
          />
        </div>
        <TextField label={labels.company} autoComplete="organization" {...register('company')} />
        <MessageField
          control={control}
          registration={register('message')}
          labels={labels}
          error={errors.message?.message}
        />
        <div className={footRow}>
          {chosen ? (
            <Text id={replyId} textStyle="sm" color="fg.muted" flex={{ md: '1' }}>
              {chosen.reply}
            </Text>
          ) : null}
          <Button
            type="submit"
            size="lg"
            loading={isSubmitting}
            loadingText={labels.sending}
            aria-describedby={chosen ? replyId : undefined}
          >
            {labels.send}
          </Button>
        </div>
      </Stack>
    </form>
  )
}

/**
 * The message, with its count from `COUNT_FROM` characters. The count is the field's helper, so it
 * is read with the field rather than announced on every keystroke. Watching here keeps the typing
 * from re-rendering the whole form.
 */
function MessageField({
  control,
  registration,
  labels,
  error,
}: {
  control: Control<ContactValues>
  registration: UseFormRegisterReturn<'message'>
  labels: ContactLabels
  error?: string
}) {
  const length = useWatch({ control, name: 'message' }).trim().length
  return (
    <TextareaField
      label={labels.message}
      required
      rows={4}
      placeholder={labels.messagePlaceholder}
      error={error}
      helper={length >= COUNT_FROM ? labels.count(length, CONTACT_MESSAGE_MAX) : undefined}
      {...registration}
    />
  )
}

/** What replaces the form once the host's `onSubmit` resolves; its heading takes focus. */
function ContactSent({
  values,
  topic,
  labels,
  onSendAnother,
}: {
  values: ContactValues
  topic?: ContactTopic
  labels: ContactLabels
  onSendAnother: () => void
}) {
  const firstName = values.name.split(/\s+/)[0] ?? values.name
  const summary = [
    ...(topic ? [{ label: labels.summaryTopic, value: topic.label }] : []),
    { label: labels.summaryMessage, value: values.message },
  ]

  return (
    <FormConfirmation
      title={labels.sentTitle}
      summary={summary}
      action={
        <Button variant="outline" size="sm" onClick={onSendAnother}>
          {labels.sendAnother}
        </Button>
      }
    >
      <Text>{labels.thanks(firstName)}</Text>
      {topic ? <Text>{topic.reply}</Text> : null}
      <Text>{labels.writeTo(values.email)}</Text>
    </FormConfirmation>
  )
}
