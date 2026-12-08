'use client'
import { zodResolver } from '@hookform/resolvers/zod'
import { CheckIcon } from 'lucide-react'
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
import {
  FormError,
  SelectField,
  TextareaField,
  TextField,
} from '../../components/forms/form-fields'
import { RadioCardField } from '../../components/forms/radio-card-field'
import { Button, Heading, Text } from '../../components/ui'
import { type ContactLabels, contactLabels } from './content'
import { contactSchema, type ContactValues, MESSAGE_MAX } from './schemas'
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

/** `defaultTopic` when it names a topic, otherwise the first; `''` without topics. */
function startingTopic(topics: ContactTopic[], defaultTopic?: string) {
  return topics.some((topic) => topic.id === defaultTopic) ? defaultTopic! : (topics[0]?.id ?? '')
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
}: ContactFormProps) {
  const words = { ...contactLabels, ...labels }
  // The next form's starting topic, and whether it takes focus (after "Send another message").
  const [draft, setDraft] = useState(() => ({
    topic: startingTopic(topics, defaultTopic),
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
  const topicId = useWatch({ control, name: 'topic' })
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

  // Each rejection gets a new id, so the alert remounts: announced and focused again even when
  // the message repeats.
  const [failure, setFailure] = useState<{ message: string; id: number } | null>(null)
  const failures = useRef(0)
  const alertRef = useRef<HTMLDivElement>(null)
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

  // On a phone the top of the form is off screen when Send is pressed: bring the alert into view
  // and give it focus, so it is seen and heard. jsdom has no `scrollIntoView`.
  useEffect(() => {
    const alert = alertRef.current
    if (!failure || !alert) return
    alert.scrollIntoView?.({ block: 'nearest' })
    alert.focus({ preventScroll: true })
  }, [failure])

  async function send(values: ContactValues) {
    setFailure(null)
    try {
      await onSubmit(values)
    } catch (cause) {
      if (!mounted.current) return
      failures.current += 1
      setFailure({ message: rejectionMessage(cause) ?? labels.failed, id: failures.current })
      return
    }
    if (mounted.current) onSent(values)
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
    <form noValidate onSubmit={submit}>
      <Stack gap="4">
        {failure ? (
          // The shared alert takes no ref or tabIndex: this box takes focus for it.
          <Box key={failure.id} ref={alertRef} tabIndex={-1} outline="none" scrollMarginTop="4">
            <FormError message={failure.message} />
          </Box>
        ) : null}
        {topics.length > 0 ? (
          <Controller
            control={control}
            name="topic"
            render={({ field }) =>
              topicControl === 'cards' ? (
                <RadioCardField
                  label={labels.topicCards}
                  options={cardOptions}
                  value={field.value}
                  onChange={field.onChange}
                  helper={chosen?.note}
                />
              ) : (
                <SelectField
                  ref={field.ref}
                  label={labels.topicSelect}
                  options={selectOptions}
                  value={field.value}
                  onChange={field.onChange}
                  onBlur={field.onBlur}
                  helper={chosen?.note}
                />
              )
            }
          />
        ) : null}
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
      rows={5}
      placeholder={labels.messagePlaceholder}
      error={error}
      helper={length >= COUNT_FROM ? labels.count(length, MESSAGE_MAX) : undefined}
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
    <Box role="status" py="2">
      <div className={tick} aria-hidden="true">
        <CheckIcon />
      </div>
      {/* Focusable only from script, so no ring: it is not a control. */}
      <Heading ref={headingRef} tabIndex={-1} outline="none" textStyle="xl" letterSpacing="tight">
        {labels.sentTitle}
      </Heading>
      <Stack gap="1" mt="2" color="fg.muted">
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
