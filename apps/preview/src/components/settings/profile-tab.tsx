'use client'
import {
  Avatar,
  Button,
  Clipboard,
  Editable,
  Field,
  FileUpload,
  FormError,
  Group,
  Image,
  Input,
  InputAddon,
  Text,
} from '@kenmoini/ui'
import { PencilIcon } from 'lucide-react'
import { type ComponentProps, type RefObject, useEffect, useId, useRef, useState } from 'react'
import { css } from '../../../styled-system/css'
import { Box, Grid, HStack, Stack } from '../../../styled-system/jsx'
import { USER_ID } from '@/lib/mock-settings'
import { profileChanged, profileSaveOutcome } from '@/lib/settings-reducer'
import { SaveFooter, SettingsCard, useCardSave, useSettings } from './settings-shell'

/** One PNG or JPEG of at most 2 MB. */
const PICTURE_TYPES = ['image/png', 'image/jpeg']
const PICTURE_MAX_BYTES = 2 * 1024 * 1024
/** The drop zone never holds a file itself: the draft holds the chosen picture. */
const NO_FILES: File[] = []

type UploadApi = Parameters<ComponentProps<typeof FileUpload.Context>['children']>[0]
type Rejection = Parameters<NonNullable<FileUpload.RootProps['onFileReject']>>[0]['files'][number]

function DisplayNameField({ error }: Readonly<{ error?: string }>) {
  const { state, dispatch } = useSettings()
  const committed = state.draft.profile.displayName
  const hintId = useId()
  const errorId = useId()
  // What the field shows while it is edited; Enter or leaving it commits to the draft, Escape
  // returns to the draft's value. A Reset (the draft changing underneath) shows the new value.
  const [value, setValue] = useState(committed)
  const [shown, setShown] = useState(committed)
  if (shown !== committed) {
    setShown(committed)
    setValue(committed)
  }
  const describedBy = error ? `${hintId} ${errorId}` : hintId
  return (
    <Stack gap="1.5" minW="0">
      <Editable.Root
        value={value}
        onValueChange={(details) => setValue(details.value)}
        onValueCommit={(details) => {
          if (details.value !== committed) {
            dispatch({ type: 'profile/edit', values: { displayName: details.value } })
          }
        }}
        invalid={!!error}
        placeholder="Your name"
        translations={{ edit: 'Edit display name' }}
        flexDirection="column"
        alignItems="stretch"
      >
        <Editable.Label textStyle="label">Display name</Editable.Label>
        {/* Drawn like the card's inputs (an outline, red when invalid) so it reads as a field. */}
        <Editable.Area
          position="relative"
          borderRadius="l2"
          outlineStyle="solid"
          outlineWidth="1px"
          outlineOffset="-1px"
          outlineColor={error ? 'error' : 'gray.outline.border'}
        >
          <Editable.Input aria-describedby={describedBy} textStyle="md" px="3" py="2" />
          <Editable.Preview
            aria-describedby={describedBy}
            width="full"
            textStyle="md"
            ps="3"
            pe="9"
            py="2"
            _placeholderShown={{ color: 'fg.subtle' }}
          />
          <Editable.Context>
            {(editable) =>
              editable.editing ? null : (
                <PencilIcon
                  aria-hidden
                  className={css({
                    position: 'absolute',
                    insetEnd: '3',
                    top: '50%',
                    translate: '0 -50%',
                    boxSize: '4',
                    color: 'fg.muted',
                    pointerEvents: 'none',
                  })}
                />
              )
            }
          </Editable.Context>
        </Editable.Area>
      </Editable.Root>
      <Text id={hintId} textStyle="xs" color="fg.muted">
        Click to edit, Enter to save
      </Text>
      {error ? (
        <Text id={errorId} textStyle="sm" color="error">
          {error}
        </Text>
      ) : null}
    </Stack>
  )
}

function UserIdField() {
  const [copied, setCopied] = useState(false)
  return (
    <Stack gap="1.5" minW="0">
      <Clipboard.Root
        value={USER_ID}
        onStatusChange={(details) => setCopied(details.copied)}
        width="full"
      >
        <Clipboard.Label textStyle="label">User ID</Clipboard.Label>
        <Clipboard.Control display="flex" gap="2" width="full">
          <Clipboard.Input asChild>
            <Input flex="1" minW="0" />
          </Clipboard.Input>
          <Clipboard.Trigger asChild>
            <Button variant="outline" aria-label="Copy user ID" minW="20">
              <Clipboard.CopyText />
            </Button>
          </Clipboard.Trigger>
        </Clipboard.Control>
      </Clipboard.Root>
      {/* One persistent live region: its text changing is what gets announced. */}
      <Box role="status" srOnly>
        {copied ? 'User ID copied' : ''}
      </Box>
    </Stack>
  )
}

/** Hands the drop zone's API, which Ark gives only to the zone's children, to `apiRef`. */
function UploadApiRef({
  api,
  apiRef,
}: Readonly<{ api: UploadApi; apiRef: RefObject<UploadApi | null> }>) {
  useEffect(() => {
    apiRef.current = api
  })
  return null
}

/** The picture (or the initials without one) and the drop zone that replaces it. */
function PictureField() {
  const { state, chooseAvatar } = useSettings()
  const { avatar, displayName } = state.draft.profile
  const [message, setMessage] = useState('')
  const api = useRef<UploadApi | null>(null)

  // Ark reports one drop (or pick) through two calls in a row, in the same task: its accepted
  // file, then its rejected ones. They are gathered and the drop settled once, after both, so a
  // drop that brought a usable picture shows no message whatever else it brought.
  const drop = useRef<{ file?: File; rejections: Rejection[] } | null>(null)
  const settle = () => {
    const settled = drop.current
    drop.current = null
    if (!settled) return
    if (settled.file) {
      setMessage('')
      chooseAvatar(settled.file)
    } else {
      const tooMany = settled.rejections.some((r) => r.errors.includes('TOO_MANY_FILES'))
      setMessage(tooMany ? 'Choose one picture.' : 'Use a PNG or JPEG up to 2 MB.')
    }
    // Ark reports its rejected list only when it changes: emptying it lets the next drop of the
    // same file be reported again.
    api.current?.clearRejectedFiles()
  }
  const gather = (part: { file?: File; rejections?: Rejection[] }) => {
    if (!drop.current) {
      drop.current = { rejections: [] }
      queueMicrotask(settle)
    }
    if (part.file) drop.current.file = part.file
    if (part.rejections) drop.current.rejections.push(...part.rejections)
  }

  return (
    <HStack gap="4" alignItems="flex-start">
      {avatar ? (
        <Image
          src={avatar.url}
          alt="Profile picture"
          width="12"
          height="12"
          borderRadius="full"
          flexShrink="0"
        />
      ) : (
        <Avatar.Root size="xl">
          <Avatar.Fallback name={displayName} />
        </Avatar.Root>
      )}
      <Stack gap="1.5" flex="1" minW="0">
        <FileUpload.Root
          accept={PICTURE_TYPES}
          maxFiles={1}
          maxFileSize={PICTURE_MAX_BYTES}
          acceptedFiles={NO_FILES}
          onFileAccept={(details) => {
            const file = details.files[0]
            if (file) gather({ file })
          }}
          onFileReject={(details) => {
            if (details.files.length > 0) gather({ rejections: details.files })
          }}
          translations={{
            dropzone: 'Profile picture: drop a picture here or browse (PNG or JPEG, up to 2 MB)',
          }}
        >
          <FileUpload.Context>
            {(context) => <UploadApiRef api={context} apiRef={api} />}
          </FileUpload.Context>
          <FileUpload.HiddenInput />
          <FileUpload.Dropzone
            minH="0"
            px="4"
            py="3"
            alignItems="flex-start"
            textStyle="sm"
            color="fg.muted"
            cursor="pointer"
          >
            <span>
              Drop a picture here or{' '}
              <Text as="span" color="fg.default" textDecoration="underline">
                browse
              </Text>{' '}
              · PNG or JPEG, up to 2&nbsp;MB
            </span>
          </FileUpload.Dropzone>
        </FileUpload.Root>
        <Text role="status" textStyle="sm" color="error">
          {message}
        </Text>
      </Stack>
    </HStack>
  )
}

/** The Profile tab: one card, saved with its button. */
export function ProfileTab() {
  const { state, dispatch } = useSettings()
  const { draft, profileErrors: errors } = state
  const changed = profileChanged(state)
  // The toast and the reducer decide from the same draft: the one there as the save lands.
  const { saving, save } = useCardSave(changed, { type: 'profile/save' }, (landing) =>
    profileSaveOutcome(landing.draft.profile).ok
      ? { title: 'Profile saved', type: 'success' }
      : { title: 'Could not save profile', type: 'error' },
  )

  return (
    <SettingsCard
      title="Profile"
      description="How you appear to your team"
      footer={
        <SaveFooter
          changed={changed}
          saving={saving}
          saveLabel="Save profile"
          onReset={() => {
            if (changed && !saving) dispatch({ type: 'profile/reset' })
          }}
          onSave={save}
        />
      }
    >
      <PictureField />
      <Grid columns={{ base: 1, sm: 2 }} gap="4" alignItems="start">
        <DisplayNameField error={errors.displayName} />
        <UserIdField />
      </Grid>
      <Field.Root invalid={!!errors.website}>
        <Field.Label>Website</Field.Label>
        <Group attached width="full">
          <InputAddon>https://</InputAddon>
          <Input
            value={draft.profile.website}
            onChange={(event) =>
              dispatch({ type: 'profile/edit', values: { website: event.target.value } })
            }
            placeholder="example.com"
            autoComplete="off"
            spellCheck={false}
          />
        </Group>
        <Field.ErrorText>{errors.website}</Field.ErrorText>
      </Field.Root>
      <FormError message={errors.form} />
    </SettingsCard>
  )
}
