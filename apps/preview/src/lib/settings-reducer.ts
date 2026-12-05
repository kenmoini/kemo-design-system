import {
  appearanceDefaults,
  type AppearanceValues,
  profileDefaults,
  type ProfileValues,
  TEXT_SIZE,
} from './mock-settings'

// The Settings demo's in-memory state. Every change goes through `settingsReducer`, so it stays pure
// and deterministic. The cards that save explicitly (Profile, Appearance) edit a draft; Save copies
// it to `saved` and Reset copies `saved` back.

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
  /** The Security, Notifications and Data tabs' state: empty until those tabs hold any. */
  security: Record<string, never>
  notifications: Record<string, never>
  data: Record<string, never>
}

export type SettingsAction =
  | { type: 'profile/edit'; values: Partial<ProfileValues> }
  | { type: 'profile/save' }
  | { type: 'profile/reset' }
  | { type: 'appearance/edit'; values: Partial<AppearanceValues> }
  | { type: 'appearance/save' }
  | { type: 'appearance/reset' }

export const initialSettingsState: SettingsState = {
  saved: { profile: profileDefaults, appearance: appearanceDefaults },
  draft: { profile: profileDefaults, appearance: appearanceDefaults },
  profileErrors: {},
  security: {},
  notifications: {},
  data: {},
}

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
  }
}
