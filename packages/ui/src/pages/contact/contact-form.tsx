'use client'
import { zodResolver } from '@hookform/resolvers/zod'
import { CheckIcon, CircleAlertIcon } from 'lucide-react'
import { type FormEvent, useEffect, useId, useMemo, useRef, useState } from 'react'
import {
  type Control,
  Controller,
  type UseFormRegisterReturn,
  useForm,
  useWatch,
} from 'react-hook-form'
import { css } from '../../../styled-system/css'
import { Box, Stack, styled } from '../../../styled-system/jsx'
import { SelectField, TextareaField, TextField } from '../../components/forms/form-fields'
import { RadioCardField } from '../../components/forms/radio-card-field'
import { Alert, Button, Heading, Icon, Text } from '../../components/ui'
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

const tick = css({
  display: 'grid',
  placeItems: 'center',
  boxSize: '10',
  borderRadius: 'full',
  bg: 'green.subtle.bg',
  color: 'green.subtle.fg',
  mb: '4',
  _icon: { boxSize: '5' },
})

const summaryRow = css({
  display: 'grid',
  gridTemplateColumns: '7rem minmax(0, 1fr)',
  columnGap: '3',
  py: '2.5',
  borderBottomWidth: '1px',
  borderColor: 'border',
  textStyle: 'sm',
})

// Focusable from script only, so no ring; kept clear of the sticky bar when scrolled to.
const failureBox = css({ scrollMarginTop: '4', outline: 'none' })

/** `id` when it names one of `topics`, otherwise the first topic's; `''` without topics. */
function chosenTopicId(topics: ContactTopic[], id?: string) {
  return topics.some((topic) => topic.id === id) ? id! : (topics[0]?.id ?? '')
}

/**
 * A rejection's own message: an `Error`'s or a string's, as `useFormSubmit` reads it, or `null`
 * when it has none (the form then shows `labels.failed`, not the shared generic sentence).
 */
function rejectionMessage(cause: unknown): string | null {
  if (cause instanceof Error) return cause.message || null
  if (typeof cause === 'string') return cause || null
  return null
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

  // Each rejection gets a new id, so the alert is a new node: focused again even when the message
  // repeats.
  const [failure, setFailure] = useState<{ message: string; id: number } | null>(null)
  const failures = useRef(0)
  // A send that settles after the form has gone (unmounted, or replaced) must not touch it.
  const mounted = useRef(false)
  const busy = useRef(false)

  useEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
    }
  }, [])

  useEffect(() => {
    if (focusName) setFocus('name')
  }, [focusName, setFocus])

  // The house forms pass the host's callback through `useFormSubmit`; this form does the same work
  // itself because it also needs: a "sent" state, `labels.failed` (not the shared generic sentence)
  // for a rejection without a message, no state set after an unmount, and an id per rejection.
  async function send(values: ContactValues) {
    setFailure(null)
    const sending = { ...values, topic: chosenTopicId(topics, values.topic) }
    try {
      await onSubmit(sending)
    } catch (cause) {
      if (!mounted.current) return
      failures.current += 1
      setFailure({ message: rejectionMessage(cause) ?? labels.failed, id: failures.current })
      return
    }
    if (mounted.current) onSent(sending)
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    // While a submit runs (its validation and the host's `onSubmit`), another one does nothing. The
    // disabled button already stops a click and Enter in a field; this covers a script's submit.
    if (busy.current) {
      event.preventDefault()
      return
    }
    busy.current = true
    void handleSubmit(send)(event).finally(() => {
      busy.current = false
    })
  }

  return (
    <form noValidate aria-label={label} aria-labelledby={labelledBy} onSubmit={submit}>
      <Stack gap="4">
        {failure ? <FailureAlert key={failure.id} message={failure.message} /> : null}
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
 * The failure at the top of the form: Park's alert, bordered in the error palette (the playback's
 * red box). On mount it scrolls into view and takes focus, since on a phone the top of the form is
 * off screen when Send is pressed. Focus is the announcement, so it is not a `role="alert"` (that
 * would read the message a second time). It is a group named by its message, so focus reads the
 * message once in every screen reader, whereas an unnamed focused `div` is read inconsistently.
 */
function FailureAlert({ message }: { message: string }) {
  const ref = useRef<HTMLDivElement>(null)
  const textId = useId()
  useEffect(() => {
    // jsdom (and very old browsers) have no `scrollIntoView`.
    ref.current?.scrollIntoView?.({ block: 'nearest' })
    ref.current?.focus({ preventScroll: true })
  }, [])
  return (
    <Alert.Root
      ref={ref}
      status="error"
      variant="surface"
      role="group"
      aria-labelledby={textId}
      tabIndex={-1}
      className={failureBox}
    >
      {/* Park's indicator draws the info glyph whatever the status, so this draws its own. */}
      <Icon aria-hidden="true">
        <CircleAlertIcon />
      </Icon>
      <Alert.Content>
        <Alert.Description id={textId}>{message}</Alert.Description>
      </Alert.Content>
    </Alert.Root>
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
  const headingRef = useRef<HTMLHeadingElement>(null)
  // The form, and the button that had focus, are gone: move focus to the heading.
  useEffect(() => {
    headingRef.current?.focus()
  }, [])
  const firstName = values.name.split(/\s+/)[0] ?? values.name

  return (
    <Box py="2">
      <div className={tick} aria-hidden="true">
        <CheckIcon />
      </div>
      {/* Focusable only from script, so no ring: it is not a control. */}
      <Heading ref={headingRef} tabIndex={-1} outline="none" textStyle="xl" letterSpacing="tight">
        {labels.sentTitle}
      </Heading>
      {/* The status is the three sentences; the heading is announced by taking focus. */}
      <Stack role="status" gap="1" mt="2" color="fg.muted">
        <Text>{labels.thanks(firstName)}</Text>
        {topic ? <Text>{topic.reply}</Text> : null}
        <Text>{labels.writeTo(values.email)}</Text>
      </Stack>
      <styled.dl my="5" borderTopWidth="1px" borderColor="border">
        {topic ? (
          <div className={summaryRow}>
            <styled.dt color="fg.muted">{labels.summaryTopic}</styled.dt>
            <styled.dd m="0">{topic.label}</styled.dd>
          </div>
        ) : null}
        <div className={summaryRow}>
          <styled.dt color="fg.muted">{labels.summaryMessage}</styled.dt>
          <styled.dd m="0" whiteSpace="pre-wrap" overflowWrap="anywhere">
            {values.message}
          </styled.dd>
        </div>
      </styled.dl>
      <Button variant="outline" size="sm" onClick={onSendAnother}>
        {labels.sendAnother}
      </Button>
    </Box>
  )
}
