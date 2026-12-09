'use client'
import { zodResolver } from '@hookform/resolvers/zod'
import { useId, useState } from 'react'
import { type Control, Controller, type UseFormRegister, useForm, useWatch } from 'react-hook-form'
import { css } from '../../../styled-system/css'
import { Stack, styled } from '../../../styled-system/jsx'
import { FileField } from '../../components/forms/file-field'
import { FormConfirmation } from '../../components/forms/form-confirmation'
import { FormFailure } from '../../components/forms/form-failure'
import { TextareaField, TextField } from '../../components/forms/form-fields'
import { useFormSend } from '../../components/forms/use-form-send'
import { LinkButton } from '../../components/link-button/link-button'
import { Button, Heading, Text } from '../../components/ui'
import { type CareersApplyLabels, careersApplyLabels } from './content'
import {
  CAREERS_CV_MAX_BYTES,
  CAREERS_NOTE_MAX,
  type CareersApplyInput,
  careersApplySchema,
  type CareersApplyValues,
} from './schemas'
import type { CareersApplyFormProps } from './types'

/**
 * The note's count shows from this many characters (trimmed, as the limit counts), as Contact's
 * message's does.
 */
const COUNT_FROM = 1800

/** The CV's kinds: a media type to its extensions, as `FileField` takes them; either may match. */
const CV_KINDS = {
  'application/pdf': ['.pdf'],
  'application/msword': ['.doc'],
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['.docx'],
}

// Two fields side by side from `md`, stacked below.
const pair = css({
  display: 'grid',
  gridTemplateColumns: { base: '1fr', md: 'repeat(2, minmax(0, 1fr))' },
  gap: '4',
})

// The privacy line at the start and Send at the end from `md`; below, the line over a full-width
// button. Without a line the button still sits at the end.
const footRow = css({
  display: 'flex',
  flexDirection: { base: 'column', md: 'row' },
  alignItems: { base: 'stretch', md: 'center' },
  justifyContent: 'flex-end',
  gap: '3',
})

/**
 * The apply form: its heading and line, then full name and email, where the applicant is based and
 * a link, the CV and a note. Nothing is validated until Send; then each field in error says why,
 * focus goes to the first (the drop zone when it is the CV), and fields re-validate as they change.
 * While `onSubmit` is pending the button waits; a rejection keeps everything, the file included,
 * and shows its message in a focused alert at the top of the form; a resolution replaces the
 * heading, the line and the form with a confirmation whose heading takes focus. The form draws no
 * card of its own.
 */
export function CareersApplyForm({
  title,
  description,
  role,
  onSubmit,
  reply,
  privacy,
  rolesHref,
  linkComponent,
  labels,
}: CareersApplyFormProps) {
  const words = { ...careersApplyLabels, ...labels }
  const [sent, setSent] = useState<CareersApplyValues | null>(null)

  if (sent) {
    return (
      <ApplySent
        values={sent}
        role={role}
        reply={reply}
        rolesHref={rolesHref}
        linkComponent={linkComponent}
        labels={words}
      />
    )
  }
  return (
    <ApplyFields
      title={title}
      description={description}
      privacy={privacy}
      onSubmit={onSubmit}
      onSent={setSent}
      labels={words}
    />
  )
}

interface ApplyFieldsProps {
  title: string
  description?: string
  privacy: CareersApplyFormProps['privacy']
  onSubmit: CareersApplyFormProps['onSubmit']
  onSent: (values: CareersApplyValues) => void
  labels: CareersApplyLabels
}

/** The heading, its line and the form; they go together when the confirmation replaces them. */
function ApplyFields({ title, description, privacy, onSubmit, onSent, labels }: ApplyFieldsProps) {
  const {
    control,
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<CareersApplyInput, unknown, CareersApplyValues>({
    resolver: zodResolver(careersApplySchema),
    defaultValues: { name: '', email: '', location: '', link: '', cv: [], note: '' },
    mode: 'onSubmit',
    reValidateMode: 'onChange',
  })
  const { submit, failure } = useFormSend<CareersApplyValues>({
    handleSubmit,
    onSubmit,
    onSent,
    failed: labels.failed,
  })
  const titleId = useId()
  const privacyId = useId()

  return (
    <>
      <styled.div mb="5">
        <Heading as="h2" id={titleId} textStyle="xl" letterSpacing="tight" m="0">
          {title}
        </Heading>
        {description ? (
          <styled.p textStyle="sm" color="fg.muted" mt="1" mb="0">
            {description}
          </styled.p>
        ) : null}
      </styled.div>
      <form noValidate aria-labelledby={titleId} onSubmit={submit}>
        <Stack gap="4">
          {failure ? <FormFailure key={failure.id} message={failure.message} /> : null}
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
          <div className={pair}>
            <TextField
              label={labels.location}
              required
              placeholder={labels.locationPlaceholder}
              error={errors.location?.message}
              {...register('location')}
            />
            {/* A text input with the url keyboard, not `type="url"`: the browser would find a link
                without a scheme (`github.com/priya`) invalid and tell a screen reader so, though
                the schema takes it and adds the scheme. */}
            <TextField
              label={labels.link}
              inputMode="url"
              autoComplete="url"
              autoCapitalize="none"
              spellCheck={false}
              placeholder={labels.linkPlaceholder}
              error={errors.link?.message}
              {...register('link')}
            />
          </div>
          {/* react-hook-form focuses the first field in error in the order the fields registered:
              the text fields above registered in this render, the CV registers as the Controller
              renders, and the note after it, in `NoteField`'s own render: the order on screen. */}
          <Controller
            control={control}
            name="cv"
            render={({ field }) => (
              // `field.ref` is the drop zone (or "Replace" once a file is chosen), so a failed Send
              // whose first error is the CV moves focus there.
              <FileField
                ref={field.ref}
                label={labels.cv}
                required
                value={field.value}
                onChange={field.onChange}
                accept={CV_KINDS}
                maxFileSize={CAREERS_CV_MAX_BYTES}
                hint={labels.cvHint}
                error={errors.cv?.message}
                labels={{
                  drop: labels.cvDrop,
                  browse: labels.cvBrowse,
                  choose: labels.cvChoose,
                  replace: labels.cvReplace,
                  remove: labels.cvRemove,
                  refused: labels.cvRefused,
                  required: labels.cvRequired,
                }}
              />
            )}
          />
          <NoteField
            control={control}
            register={register}
            labels={labels}
            error={errors.note?.message}
          />
          <div className={footRow}>
            {privacy ? (
              <Text id={privacyId} textStyle="sm" color="fg.muted" flex={{ md: '1' }}>
                {privacy}
              </Text>
            ) : null}
            <Button
              type="submit"
              size="lg"
              loading={isSubmitting}
              loadingText={labels.sending}
              aria-describedby={privacy ? privacyId : undefined}
            >
              {labels.send}
            </Button>
          </div>
        </Stack>
      </form>
    </>
  )
}

/**
 * The note, with its count from `COUNT_FROM` characters. The count is the field's helper, so it is
 * read with the field rather than announced on every keystroke. Watching here keeps the typing from
 * re-rendering the whole form. It registers the note itself, so the note registers after the CV.
 */
function NoteField({
  control,
  register,
  labels,
  error,
}: {
  control: Control<CareersApplyInput, unknown, CareersApplyValues>
  register: UseFormRegister<CareersApplyInput>
  labels: CareersApplyLabels
  error?: string
}) {
  const length = useWatch({ control, name: 'note' }).trim().length
  return (
    <TextareaField
      label={labels.note}
      placeholder={labels.notePlaceholder}
      error={error}
      helper={length >= COUNT_FROM ? labels.count(length, CAREERS_NOTE_MAX) : undefined}
      {...register('note')}
    />
  )
}

/** What replaces the heading, its line and the form once the host's `onSubmit` resolves. */
function ApplySent({
  values,
  role,
  reply,
  rolesHref,
  linkComponent,
  labels,
}: {
  values: CareersApplyValues
  role: string
  reply: string
  rolesHref: string
  linkComponent: CareersApplyFormProps['linkComponent']
  labels: CareersApplyLabels
}) {
  const firstName = values.name.split(/\s+/)[0] ?? values.name
  return (
    <FormConfirmation
      title={labels.sentTitle}
      summary={[
        { label: labels.summaryRole, value: role },
        { label: labels.summaryCv, value: values.cv.name },
      ]}
      action={
        <LinkButton href={rolesHref} linkComponent={linkComponent} variant="outline" size="sm">
          {labels.allRoles}
        </LinkButton>
      }
    >
      <Text>{labels.thanks(firstName)}</Text>
      <Text>{reply}</Text>
      <Text>{labels.writeTo(values.email)}</Text>
    </FormConfirmation>
  )
}
