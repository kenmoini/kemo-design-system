'use client'
import { Button, Card, PageHeader, RouteTabs } from '@kenmoini/ui'
import NextLink from 'next/link'
import { useSelectedLayoutSegment } from 'next/navigation'
import {
  createContext,
  type Dispatch,
  type ReactNode,
  type RefObject,
  useContext,
  useEffect,
  useReducer,
  useRef,
  useState,
} from 'react'
import { css } from '../../../styled-system/css'
import { Stack } from '../../../styled-system/jsx'
import { ConsoleFrame } from '@/components/console/console-frame'
import { settingsTabs, tabHref } from '@/lib/mock-settings'
import { notify } from '@/lib/notify'
import {
  initialSettingsState,
  type SettingsAction,
  type SettingsState,
  settingsReducer,
} from '@/lib/settings-reducer'

/** How long a mock save takes; the Save button shows its loading state meanwhile. */
export const SAVE_DELAY_MS = 300

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms))

interface SettingsContextValue {
  state: SettingsState
  dispatch: Dispatch<SettingsAction>
  /** The state as last rendered, for work that finishes after a wait (a save landing). */
  latest: RefObject<SettingsState>
  /** Put a picture from the drop zone into the Profile draft, shown through an object URL. */
  chooseAvatar: (file: File) => void
}

const SettingsContext = createContext<SettingsContextValue | null>(null)

export function useSettings(): SettingsContextValue {
  const value = useContext(SettingsContext)
  if (!value)
    throw new Error('useSettings needs the SettingsShell around it (app/settings/layout).')
  return value
}

/**
 * The Settings page's shell for every `/settings/*` route: the console frame, the page header, the
 * tab strip (the URL's tab is current) and the demo's in-memory state, kept while the tabs change
 * underneath. The header and the strip live here, above the `[[...tab]]` page, because Next remounts
 * the page when its params change: a strip inside it would lose the focus of the tab just followed.
 */
export function SettingsShell({ children }: Readonly<{ children: ReactNode }>) {
  const segment = useSelectedLayoutSegment()
  const tab = settingsTabs.find((t) => t.id === segment)?.id ?? 'profile'
  const [state, dispatch] = useReducer(settingsReducer, initialSettingsState)
  const latest = useRef(state)
  useEffect(() => {
    latest.current = state
  }, [state])

  // Every object URL made for a chosen picture. One is let go once neither the saved nor the edited
  // profile shows it (replaced, or reset away), and all of them when the demo goes away.
  const pictureUrls = useRef(new Set<string>())
  const savedUrl = state.saved.profile.avatar?.url
  const draftUrl = state.draft.profile.avatar?.url
  useEffect(() => {
    for (const url of pictureUrls.current) {
      if (url === savedUrl || url === draftUrl) continue
      URL.revokeObjectURL(url)
      pictureUrls.current.delete(url)
    }
  }, [savedUrl, draftUrl])
  useEffect(() => {
    const urls = pictureUrls.current
    return () => {
      for (const url of urls) URL.revokeObjectURL(url)
      urls.clear()
    }
  }, [])

  const value: SettingsContextValue = {
    state,
    dispatch,
    latest,
    chooseAvatar: (file) => {
      const url = URL.createObjectURL(file)
      pictureUrls.current.add(url)
      dispatch({ type: 'profile/edit', values: { avatar: { name: file.name, url } } })
    },
  }

  return (
    <SettingsContext.Provider value={value}>
      <ConsoleFrame active="settings">
        <Stack gap="6">
          <PageHeader
            title="Settings"
            context="Your profile, how the console looks, and how it reaches you"
          />
          <RouteTabs tabs={settingsTabs} activeTab={tab} tabHref={tabHref} linkComponent={NextLink}>
            {children}
          </RouteTabs>
        </Stack>
      </ConsoleFrame>
    </SettingsContext.Provider>
  )
}

/** One settings card: a title, a one-line description, the fields and, when it saves, a footer. */
export function SettingsCard({
  title,
  description,
  footer,
  children,
}: Readonly<{ title: string; description: string; footer?: ReactNode; children: ReactNode }>) {
  return (
    <Card.Root maxW="34rem">
      <Card.Header pb="4" borderBottomWidth="1px">
        <Card.Title asChild>
          <h2>{title}</h2>
        </Card.Title>
        <Card.Description>{description}</Card.Description>
      </Card.Header>
      <Card.Body pt="5" gap="5">
        {children}
      </Card.Body>
      {footer}
    </Card.Root>
  )
}

// The button recipe tints on hover unless the button is `:disabled`; one that is off through
// `aria-disabled` (so it keeps focus) keeps its resting background instead.
export const offOutline = css({
  '&[aria-disabled=true]': { cursor: 'not-allowed', _hover: { bg: 'transparent' } },
})
export const offSolid = css({
  '&[aria-disabled=true]': { cursor: 'not-allowed', _hover: { bg: 'colorPalette.solid.bg' } },
})

/**
 * A card's Save: refused while nothing has changed or a save runs; otherwise the button shows its
 * loading state for `SAVE_DELAY_MS`, then `action` is dispatched and `report` picks the toast. The
 * card stays editable during the wait, so `report` reads the state as the save lands: the same
 * draft the reducer then saves, so the toast tells what was saved.
 */
export function useCardSave(
  changed: boolean,
  action: SettingsAction,
  report: (state: SettingsState) => Parameters<typeof notify>[0],
) {
  const { dispatch, latest } = useSettings()
  const [saving, setSaving] = useState(false)
  const save = async () => {
    if (!changed || saving) return
    setSaving(true)
    await wait(SAVE_DELAY_MS)
    const toast = report(latest.current)
    dispatch(action)
    setSaving(false)
    notify(toast)
  }
  return { saving, save }
}

interface SaveFooterProps {
  /** Whether the draft differs from the saved values; both buttons are off when it does not. */
  changed: boolean
  saving: boolean
  saveLabel: string
  onReset: () => void
  onSave: () => void
}

/**
 * A card's Reset and Save. Both stay focusable when there is nothing to do (`aria-disabled`); the
 * handlers refuse instead. Save's loading state disables it, which drops its focus to the page, so
 * focus goes back to it when the save ends (unless it moved elsewhere meanwhile).
 */
export function SaveFooter({ changed, saving, saveLabel, onReset, onSave }: SaveFooterProps) {
  const saveRef = useRef<HTMLButtonElement>(null)
  const wasSaving = useRef(false)
  useEffect(() => {
    if (saving) {
      wasSaving.current = true
      return
    }
    if (!wasSaving.current) return
    wasSaving.current = false
    const active = document.activeElement
    if (saveRef.current?.isConnected && (active === null || active === document.body)) {
      saveRef.current.focus()
    }
  }, [saving])

  const resetOff = !changed || saving
  return (
    <Card.Footer pt="4" pb="4" borderTopWidth="1px">
      <Button
        variant="outline"
        aria-disabled={resetOff || undefined}
        className={resetOff ? offOutline : undefined}
        onClick={onReset}
      >
        Reset
      </Button>
      <Button
        ref={saveRef}
        variant="solid"
        loading={saving}
        aria-disabled={!changed || undefined}
        className={!changed ? offSolid : undefined}
        onClick={onSave}
      >
        {saveLabel}
      </Button>
    </Card.Footer>
  )
}
