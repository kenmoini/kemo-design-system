import {
  appearanceDefaults,
  type AppearanceValues,
  channelOptions,
  dataDefaults,
  type DataValues,
  type DateRange,
  delimiterOptions,
  notificationDefaults,
  type NotificationValues,
  profileDefaults,
  type ProfileValues,
  RATING_MAX,
  securityDefaults,
  type SecurityValues,
  SETTINGS_TODAY,
  TEXT_SIZE,
  timeZones,
} from './mock-settings'

// The Settings demo's in-memory state. Every change goes through `settingsReducer`, so it stays pure
// and deterministic. The cards that save explicitly (Profile, Appearance) edit a draft; Save copies
// it to `saved` and Reset copies `saved` back. Two-step verification saves with its button too; the
// other Security, Notifications and Data controls change the state as they are used.

/** What the explicitly saved cards hold. */
export interface SettingsForms {
  profile: ProfileValues
  appearance: AppearanceValues
}

/** The Profile fields' own errors. */
export interface ProfileErrors {
  displayName?: string
  website?: string
}

export interface SettingsState {
  /** The values as last saved. */
  saved: SettingsForms
  /** The values being edited; Save copies them to `saved`, Reset copies `saved` back. */
  draft: SettingsForms
  /** What the last Profile save refused: the fields' errors, or `form` when the server did. */
  profileErrors: ProfileErrors & { form?: string }
  security: SecurityValues
  notifications: NotificationValues
  data: DataValues
}

/** A change to the notification settings; `events` names only the switches that change. */
export type NotificationsPatch = Partial<Omit<NotificationValues, 'events'>> & {
  events?: Record<string, boolean>
}

export type SettingsAction =
  | { type: 'profile/edit'; values: Partial<ProfileValues> }
  | { type: 'profile/save' }
  | { type: 'profile/reset' }
  | { type: 'appearance/edit'; values: Partial<AppearanceValues> }
  | { type: 'appearance/save' }
  | { type: 'appearance/reset' }
  | { type: 'security/verify'; code: string }
  | { type: 'security/turnOff' }
  | { type: 'security/signOut'; sessionId: string }
  | { type: 'notifications/set'; patch: NotificationsPatch }
  | { type: 'data/setRange'; range: DateRange | null }
  | { type: 'data/setDelimiter'; delimiter: string }
  | { type: 'data/setSystemEvents'; on: boolean }
  | { type: 'data/rate'; stars: number }

export const initialSettingsState: SettingsState = {
  saved: { profile: profileDefaults, appearance: appearanceDefaults },
  draft: { profile: profileDefaults, appearance: appearanceDefaults },
  profileErrors: {},
  security: securityDefaults,
  notifications: notificationDefaults,
  data: dataDefaults,
}

// Dates. The demo keeps days as ISO strings (`2026-12-12`) and counts and writes them here, in UTC,
// without reading the clock.

const ISO_DAY = /^(\d{4})-(\d{2})-(\d{2})$/
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const pad = (n: number) => String(n).padStart(2, '0')
const isoDayOf = (date: Date) =>
  `${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())}`

/** The ISO date `days` days after `iso` (before it when negative). */
export function addDays(iso: string, days: number): string {
  const [, y, m, d] = ISO_DAY.exec(iso) ?? []
  return isoDayOf(new Date(Date.UTC(Number(y), Number(m) - 1, Number(d) + days)))
}

/**
 * The ISO day of a date the date picker gives: a `CalendarDate` writes itself as `2026-12-12`, and
 * a date-time starts with its day.
 */
export const pickedDay = (date: { toString(): string }): string => date.toString().slice(0, 10)

/** Whether `value` is an ISO date of a day that exists (`2026-02-30` is not one). */
const isIsoDay = (value: string): boolean => ISO_DAY.test(value) && addDays(value, 0) === value

/** "12 Dec 2026" for `2026-12-12`. */
export function formatDay(iso: string): string {
  const [, y, m, d] = ISO_DAY.exec(iso) ?? []
  return `${Number(d)} ${MONTHS[Number(m) - 1]} ${y}`
}

/** "2 Dec 2026, 09:14 UTC" for `2026-12-02T09:14:00Z`. */
export function formatSignedIn(isoDateTime: string): string {
  const at = new Date(isoDateTime)
  return `${formatDay(isoDayOf(at))}, ${pad(at.getUTCHours())}:${pad(at.getUTCMinutes())} UTC`
}

/** The last `days` days, ending today: "Last 7 days" is today minus six days to today. */
export const lastDaysRange = (days: number, today: string = SETTINGS_TODAY): DateRange => ({
  from: addDays(today, -(days - 1)),
  to: today,
})

// Security

/** The demo's failure path: a code ending in 0 is wrong. */
export const CODE_REFUSED = 'That code is not right. Check your authenticator app and try again.'
export const CODE_INCOMPLETE = 'Enter the six digits from your authenticator app.'

export type TwoStepOutcome = { ok: true } | { ok: false; error: string }

/**
 * What turning two-step verification on with `code` does. The reducer's `security/verify` applies
 * it and the Turn on button reports it, both for the same code: six digits not ending in 0 turn it
 * on; anything else is refused with the reason.
 */
export function twoStepOutcome(code: string): TwoStepOutcome {
  if (!/^\d{6}$/.test(code)) return { ok: false, error: CODE_INCOMPLETE }
  if (code.endsWith('0')) return { ok: false, error: CODE_REFUSED }
  return { ok: true }
}

// Notifications

export const TIME_ZONE_REFUSED = 'Choose a time zone from the list.'
export const PAUSE_REFUSED = `Pick a day from ${formatDay(SETTINGS_TODAY)} onwards.`

export type NotificationsOutcome =
  { ok: true; notifications: NotificationValues } | { ok: false; error: string }

/**
 * What a change to the notification settings does: the reducer applies it and the control's toast
 * reports it. A time zone outside the list, or a pause-until day that is not a real day or comes
 * before the demo's today, refuses the whole change. Channels keep their fixed order without
 * repeats; an event the demo does not list is ignored.
 */
export function notificationsOutcome(
  current: NotificationValues,
  patch: NotificationsPatch,
): NotificationsOutcome {
  const next = { ...current }
  if (patch.channels) {
    const chosen = patch.channels
    next.channels = channelOptions.map((o) => o.value).filter((c) => chosen.includes(c))
  }
  if (patch.timeZone !== undefined) {
    if (!timeZones.includes(patch.timeZone)) return { ok: false, error: TIME_ZONE_REFUSED }
    next.timeZone = patch.timeZone
  }
  if (patch.pauseUntil !== undefined) {
    if (!isIsoDay(patch.pauseUntil) || patch.pauseUntil < SETTINGS_TODAY) {
      return { ok: false, error: PAUSE_REFUSED }
    }
    next.pauseUntil = patch.pauseUntil
  }
  if (patch.events) {
    const events = { ...current.events }
    for (const [id, on] of Object.entries(patch.events)) {
      if (Object.hasOwn(events, id)) events[id] = on
    }
    next.events = events
  }
  return { ok: true, notifications: next }
}

// Data

/** A range of two real days, the first not after the second. */
const isRange = (range: DateRange) =>
  isIsoDay(range.from) && isIsoDay(range.to) && range.from <= range.to

const LABEL = '[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?'
/** Two or more dot-separated labels of letters, digits and inner hyphens: no scheme, port or path. */
const HOST_NAME = new RegExp(`^${LABEL}(?:\\.${LABEL})+$`, 'i')

/** The Profile fields' errors: a display name is required; a website, when given, is a host name. */
export function validateProfile(profile: ProfileValues): ProfileErrors {
  const errors: ProfileErrors = {}
  if (!profile.displayName.trim()) errors.displayName = 'Enter a display name.'
  if (profile.website && !HOST_NAME.test(profile.website)) {
    errors.website = 'Enter a host name, such as kemo.example.'
  }
  return errors
}

/** The demo's failure path: the (mock) server refuses a display name or website with "fail" in it. */
export const PROFILE_REFUSED =
  'Could not save your profile: the demo refuses a display name or website that contains "fail".'

export type ProfileSaveOutcome =
  { ok: true; profile: ProfileValues } | { ok: false; errors: SettingsState['profileErrors'] }

/**
 * What saving `profile` does. The reducer's `profile/save` applies it and the Save button's toast
 * reports it, both from the same draft. It fails with the fields' errors when there are any (an
 * invalid profile is never sent), else with the server's refusal; otherwise it saves the profile
 * with its display name trimmed.
 */
export function profileSaveOutcome(profile: ProfileValues): ProfileSaveOutcome {
  const errors = validateProfile(profile)
  if (hasErrors(errors)) return { ok: false, errors }
  if (/fail/i.test(profile.displayName) || /fail/i.test(profile.website)) {
    return { ok: false, errors: { form: PROFILE_REFUSED } }
  }
  return { ok: true, profile: { ...profile, displayName: profile.displayName.trim() } }
}

const hasErrors = (errors: object): boolean => Object.keys(errors).length > 0

/** Whether the Profile draft differs from what was last saved. */
export function profileChanged({ saved, draft }: SettingsState): boolean {
  return (
    saved.profile.displayName !== draft.profile.displayName ||
    saved.profile.website !== draft.profile.website ||
    saved.profile.avatar?.url !== draft.profile.avatar?.url
  )
}

/** Whether the Appearance draft differs from what was last saved. */
export function appearanceChanged({ saved, draft }: SettingsState): boolean {
  const [a, b] = [saved.appearance, draft.appearance]
  return (
    a.theme !== b.theme ||
    a.accent !== b.accent ||
    a.layout !== b.layout ||
    a.textSize !== b.textSize
  )
}

/**
 * After a failed save, the fields showing an error are checked again as they change (an error
 * clears once its field is valid), and the server's refusal goes with the first edit.
 */
function recheck(shown: SettingsState['profileErrors'], profile: ProfileValues): ProfileErrors {
  const current = validateProfile(profile)
  const errors: ProfileErrors = {}
  if (shown.displayName && current.displayName) errors.displayName = current.displayName
  if (shown.website && current.website) errors.website = current.website
  return errors
}

const clampTextSize = (size: number) =>
  Math.min(TEXT_SIZE.max, Math.max(TEXT_SIZE.min, Math.round(size)))

export function settingsReducer(state: SettingsState, action: SettingsAction): SettingsState {
  switch (action.type) {
    case 'profile/edit': {
      const profile = { ...state.draft.profile, ...action.values }
      return {
        ...state,
        draft: { ...state.draft, profile },
        profileErrors: recheck(state.profileErrors, profile),
      }
    }
    case 'profile/save': {
      const outcome = profileSaveOutcome(state.draft.profile)
      if (!outcome.ok) return { ...state, profileErrors: outcome.errors }
      return {
        ...state,
        saved: { ...state.saved, profile: outcome.profile },
        draft: { ...state.draft, profile: outcome.profile },
        profileErrors: {},
      }
    }
    case 'profile/reset':
      return {
        ...state,
        draft: { ...state.draft, profile: state.saved.profile },
        profileErrors: {},
      }
    case 'appearance/edit': {
      const { textSize, ...rest } = action.values
      const appearance = {
        ...state.draft.appearance,
        ...rest,
        ...(textSize === undefined ? {} : { textSize: clampTextSize(textSize) }),
      }
      return { ...state, draft: { ...state.draft, appearance } }
    }
    case 'appearance/save':
      return { ...state, saved: { ...state.saved, appearance: state.draft.appearance } }
    case 'appearance/reset':
      return { ...state, draft: { ...state.draft, appearance: state.saved.appearance } }
    case 'security/verify':
      if (!twoStepOutcome(action.code).ok) return state
      return { ...state, security: { ...state.security, twoStep: true } }
    case 'security/turnOff':
      return { ...state, security: { ...state.security, twoStep: false } }
    case 'security/signOut': {
      const session = state.security.sessions.find((s) => s.id === action.sessionId)
      if (!session || session.current) return state
      const sessions = state.security.sessions.filter((s) => s !== session)
      return { ...state, security: { ...state.security, sessions } }
    }
    case 'notifications/set': {
      const outcome = notificationsOutcome(state.notifications, action.patch)
      return outcome.ok ? { ...state, notifications: outcome.notifications } : state
    }
    case 'data/setRange':
      if (action.range && !isRange(action.range)) return state
      return { ...state, data: { ...state.data, range: action.range } }
    case 'data/setDelimiter': {
      const option = delimiterOptions.find((o) => o.value === action.delimiter)
      return option ? { ...state, data: { ...state.data, delimiter: option.value } } : state
    }
    case 'data/setSystemEvents':
      return { ...state, data: { ...state.data, systemEvents: action.on } }
    case 'data/rate': {
      const stars = Number.isFinite(action.stars) ? Math.round(action.stars) : 0
      return { ...state, data: { ...state.data, stars: Math.min(RATING_MAX, Math.max(0, stars)) } }
    }
  }
}
