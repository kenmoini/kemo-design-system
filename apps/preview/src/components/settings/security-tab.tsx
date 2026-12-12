'use client'
import {
  Button,
  Card,
  Clipboard,
  HoverCard,
  Input,
  PinInput,
  Popover,
  Portal,
  Text,
} from '@kenmoini/ui'
import { ShieldCheckIcon } from 'lucide-react'
import { useEffect, useId, useRef, useState } from 'react'
import { css } from '../../../styled-system/css'
import { Box, Grid, HStack, Stack, styled } from '../../../styled-system/jsx'
import { RECOVERY_CODES, type Session, sessionName } from '@/lib/mock-settings'
import { notify } from '@/lib/notify'
import { formatSignedIn, twoStepOutcome } from '@/lib/settings-reducer'
import { offOutline, offSolid, SettingsCard, useCardSave, useSettings } from './settings-shell'

const CODE_BOXES = [0, 1, 2, 3, 4, 5]
const NO_CODE = CODE_BOXES.map(() => '')

function RecoveryCodesField() {
  const [copied, setCopied] = useState(false)
  const hintId = useId()
  return (
    <Stack gap="1.5" minW="0">
      <Clipboard.Root
        value={RECOVERY_CODES.join(' ')}
        onStatusChange={(details) => setCopied(details.copied)}
        width="full"
      >
        <Clipboard.Label textStyle="label">Recovery codes</Clipboard.Label>
        <Clipboard.Control display="flex" gap="2" width="full">
          <Clipboard.Input asChild>
            <Input flex="1" minW="0" textOverflow="ellipsis" aria-describedby={hintId} />
          </Clipboard.Input>
          <Clipboard.Trigger asChild>
            <Button variant="outline" aria-label="Copy recovery codes" minW="20">
              <Clipboard.CopyText />
            </Button>
          </Clipboard.Trigger>
        </Clipboard.Control>
      </Clipboard.Root>
      <Text id={hintId} textStyle="xs" color="fg.muted">
        Each code signs you in once without your phone. Keep them somewhere safe.
      </Text>
      {/* One persistent live region: its text changing is what gets announced. */}
      <Box role="status" srOnly>
        {copied ? 'Recovery codes copied' : ''}
      </Box>
    </Stack>
  )
}

/**
 * Two-step verification. Off, it takes a six-digit code and Turn on saves it like the other cards
 * (a 300 ms wait with a loading button); a code ending in 0 is refused inline and by toast, and the
 * boxes clear for another try. On, it says so and Turn off turns it off at once.
 */
function TwoStepCard() {
  const { state, dispatch } = useSettings()
  const on = state.security.twoStep
  const [digits, setDigits] = useState<string[]>(NO_CODE)
  const [error, setError] = useState('')
  const code = digits.join('')
  const complete = /^\d{6}$/.test(code)
  const errorId = useId()

  // Where focus goes once the card has changed: the first box after a refused code or Turn off
  // (the button that had focus is gone or disabled), the "is on" line after a good code.
  const firstBox = useRef<HTMLInputElement>(null)
  const onLine = useRef<HTMLParagraphElement>(null)
  const [focusRequest, setFocusRequest] = useState<{ to: 'code' | 'on' } | null>(null)
  useEffect(() => {
    if (!focusRequest) return
    ;(focusRequest.to === 'code' ? firstBox.current : onLine.current)?.focus()
  }, [focusRequest])

  // The toast, the inline error and the reducer all decide from the code this click sends.
  const { saving, save } = useCardSave(complete, { type: 'security/verify', code }, () => {
    const outcome = twoStepOutcome(code)
    setDigits(NO_CODE)
    setError(outcome.ok ? '' : outcome.error)
    setFocusRequest({ to: outcome.ok ? 'on' : 'code' })
    return outcome.ok
      ? { title: 'Two-step verification is on', type: 'success' }
      : { title: 'Could not turn on two-step verification', type: 'error' }
  })

  const cancelOff = (code === '' && !error) || saving
  const cancel = () => {
    if (cancelOff) return
    setDigits(NO_CODE)
    setError('')
  }
  const turnOff = () => {
    dispatch({ type: 'security/turnOff' })
    setFocusRequest({ to: 'code' })
    notify({ title: 'Two-step verification is off', type: 'info' })
  }

  return (
    <SettingsCard
      title="Two-step verification"
      description={
        on
          ? 'Signing in asks for a code from your authenticator app'
          : 'Enter the six-digit code from your authenticator app'
      }
      footer={
        on ? undefined : (
          <Card.Footer pt="4" pb="4" borderTopWidth="1px">
            <Button
              variant="outline"
              aria-disabled={cancelOff || undefined}
              className={cancelOff ? offOutline : undefined}
              onClick={cancel}
            >
              Cancel
            </Button>
            <Button
              variant="solid"
              loading={saving}
              aria-disabled={!complete || undefined}
              className={!complete ? offSolid : undefined}
              onClick={save}
            >
              Turn on
            </Button>
          </Card.Footer>
        )
      }
    >
      {/* From `sm` the code and the recovery codes sit side by side, as in the approved layout. */}
      <Grid
        gridTemplateColumns={
          on ? 'minmax(0, 1fr)' : { base: 'minmax(0, 1fr)', sm: 'auto minmax(0, 1fr)' }
        }
        rowGap="5"
        columnGap="6"
        alignItems="start"
      >
        {on ? (
          <HStack gap="4" justify="space-between" flexWrap="wrap">
            <HStack gap="2">
              <ShieldCheckIcon
                aria-hidden
                className={css({ boxSize: '5', color: 'green.11', flexShrink: '0' })}
              />
              <Text
                ref={onLine}
                tabIndex={-1}
                fontWeight="medium"
                outline="none"
                focusVisibleRing="outside"
                borderRadius="l1"
              >
                Two-step verification is on
              </Text>
            </HStack>
            <Button variant="outline" onClick={turnOff}>
              Turn off
            </Button>
          </HStack>
        ) : (
          <Stack gap="1.5">
            <PinInput.Root
              value={digits}
              onValueChange={(details) => {
                setDigits(details.value)
                // A refused code's message goes with the first edit, as Profile's refusal does.
                if (error) setError('')
              }}
              type="numeric"
              otp
              invalid={!!error}
              translations={{ inputLabel: (index, length) => `Digit ${index + 1} of ${length}` }}
              display="flex"
              flexDirection="column"
              alignItems="flex-start"
              gap="1.5"
            >
              <PinInput.Label textStyle="label">Verification code</PinInput.Label>
              <PinInput.Control>
                {CODE_BOXES.map((index) => (
                  <PinInput.Input
                    key={index}
                    index={index}
                    ref={index === 0 ? firstBox : undefined}
                    aria-describedby={error ? errorId : undefined}
                  />
                ))}
              </PinInput.Control>
              <PinInput.HiddenInput />
            </PinInput.Root>
            {error ? (
              // Wraps to the boxes' width instead of widening the column (`contain` gives it no
              // width of its own).
              <Text id={errorId} textStyle="sm" color="error" contain="inline-size">
                {error}
              </Text>
            ) : null}
          </Stack>
        )}
        <RecoveryCodesField />
      </Grid>
    </SettingsCard>
  )
}

/**
 * The device's name, with its browser version, place and sign-in time in a hover card. A hover card
 * opens on hover and focus only, so the name also toggles it when clicked: that is how a touch
 * screen reaches the details (a tap elsewhere closes it).
 */
function SessionName({ session }: Readonly<{ session: Session }>) {
  const detailsId = useId()
  const [open, setOpen] = useState(false)
  const where = `${session.browser} ${session.version} · ${session.place}`
  const when = `Signed in ${formatSignedIn(session.signedInAt)}`
  return (
    <>
      <HoverCard.Root
        open={open}
        onOpenChange={(details) => setOpen(details.open)}
        positioning={{ placement: 'bottom-start' }}
      >
        <HoverCard.Trigger asChild>
          <Button
            variant="plain"
            size="sm"
            ms="-2"
            px="2"
            minW="0"
            textDecoration="underline"
            textDecorationStyle="dotted"
            textUnderlineOffset="0.25em"
            aria-describedby={detailsId}
            onClick={() => setOpen((shown) => !shown)}
          >
            {sessionName(session)}
          </Button>
        </HoverCard.Trigger>
        <Portal>
          <HoverCard.Positioner>
            <HoverCard.Content>
              <HoverCard.Arrow>
                <HoverCard.ArrowTip />
              </HoverCard.Arrow>
              <Stack gap="1">
                <Text fontWeight="medium">{session.device}</Text>
                <Text textStyle="sm" color="fg.muted">
                  {where}
                </Text>
                <Text textStyle="sm" color="fg.muted">
                  {when}
                </Text>
              </Stack>
            </HoverCard.Content>
          </HoverCard.Positioner>
        </Portal>
      </HoverCard.Root>
      {/* The hover card is for pointers and focus; a screen reader gets the same details as the
          name's description (read from this hidden copy, so the row does not repeat them). */}
      <styled.span id={detailsId} hidden>
        {`${where}. ${when}.`}
      </styled.span>
    </>
  )
}

/** Sign out, behind a popover that asks first. */
function SignOutButton({
  session,
  onConfirm,
}: Readonly<{ session: Session; onConfirm: () => void }>) {
  const name = sessionName(session)
  // Cancel is a plain button that closes the popover (Ark then puts focus back on Sign out): the
  // close trigger slot is drawn as a corner close button and named "close".
  const [open, setOpen] = useState(false)
  return (
    <Popover.Root
      open={open}
      onOpenChange={(details) => setOpen(details.open)}
      positioning={{ placement: 'bottom-end' }}
    >
      <Popover.Trigger asChild>
        <Button variant="outline" size="sm" aria-label={`Sign out ${name}`}>
          Sign out
        </Button>
      </Popover.Trigger>
      <Portal>
        <Popover.Positioner>
          <Popover.Content>
            <Popover.Arrow>
              <Popover.ArrowTip />
            </Popover.Arrow>
            <Popover.Header pb="4">
              <Popover.Title>{`Sign out ${name}?`}</Popover.Title>
              <Popover.Description>
                It has to sign in again to reach the console.
              </Popover.Description>
            </Popover.Header>
            <Popover.Footer>
              <Button variant="outline" size="sm" onClick={() => setOpen(false)}>
                Cancel
              </Button>
              <Button variant="solid" size="sm" colorPalette="red" onClick={onConfirm}>
                Sign out
              </Button>
            </Popover.Footer>
          </Popover.Content>
        </Popover.Positioner>
      </Portal>
    </Popover.Root>
  )
}

/** The signed-in devices; signing one out removes its row and puts focus on the list. */
function SessionsCard() {
  const { state, dispatch } = useSettings()
  const sessions = state.security.sessions
  const list = useRef<HTMLUListElement>(null)
  // The confirmed row (and the popover in it) is gone after a sign-out, so focus goes to the list.
  const [signedOut, setSignedOut] = useState(0)
  useEffect(() => {
    if (signedOut > 0) list.current?.focus()
  }, [signedOut])

  return (
    <SettingsCard title="Sessions" description="Sign out devices you do not recognise">
      <styled.ul
        ref={list}
        aria-label="Sessions"
        tabIndex={-1}
        outline="none"
        focusVisibleRing="outside"
        borderRadius="l2"
      >
        {sessions.map((session) => (
          <styled.li
            key={session.id}
            display="flex"
            alignItems="center"
            justifyContent="space-between"
            gap="3"
            py="2"
            borderTopWidth="1px"
            _first={{ borderTopWidth: '0' }}
          >
            <Box minW="0">
              <SessionName session={session} />
            </Box>
            {session.current ? (
              <Text textStyle="sm" color="fg.muted" flexShrink="0">
                This device
              </Text>
            ) : (
              <SignOutButton
                session={session}
                onConfirm={() => {
                  dispatch({ type: 'security/signOut', sessionId: session.id })
                  setSignedOut((count) => count + 1)
                  notify({ title: `Signed out ${sessionName(session)}`, type: 'success' })
                }}
              />
            )}
          </styled.li>
        ))}
      </styled.ul>
    </SettingsCard>
  )
}

/** The Security tab: two-step verification and the signed-in sessions. */
export function SecurityTab() {
  return (
    <Stack gap="6">
      <TwoStepCard />
      <SessionsCard />
    </Stack>
  )
}
