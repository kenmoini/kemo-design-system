import { describe, expect, it } from 'vitest'
import {
  appearanceDefaults,
  profileDefaults,
  type ProfileValues,
  settingsTabs,
  tabHref,
} from './mock-settings'
import {
  appearanceChanged,
  initialSettingsState,
  PROFILE_REFUSED,
  profileChanged,
  profileSaveOutcome,
  type SettingsAction,
  type SettingsState,
  settingsReducer,
  validateProfile,
} from './settings-reducer'

const run = (state: SettingsState, ...actions: SettingsAction[]) =>
  actions.reduce(settingsReducer, state)

describe('the tabs', () => {
  it('links Profile to /settings and every other tab to /settings/<id>', () => {
    expect(settingsTabs.map((tab) => tabHref(tab.id))).toEqual([
      '/settings',
      '/settings/appearance',
      '/settings/security',
      '/settings/notifications',
      '/settings/data',
    ])
  })
})

describe('the seed', () => {
  it('starts with the saved and edited copies equal, and no errors', () => {
    const state = initialSettingsState
    expect(state.saved).toEqual({ profile: profileDefaults, appearance: appearanceDefaults })
    expect(state.draft).toEqual(state.saved)
    expect(state.profileErrors).toEqual({})
    expect(profileChanged(state)).toBe(false)
    expect(appearanceChanged(state)).toBe(false)
  })
})

describe('validateProfile', () => {
  it('passes the seeded profile, and an empty website', () => {
    expect(validateProfile(profileDefaults)).toEqual({})
    expect(validateProfile({ ...profileDefaults, website: '' })).toEqual({})
  })

  it('needs a display name', () => {
    expect(validateProfile({ ...profileDefaults, displayName: '' })).toEqual({
      displayName: 'Enter a display name.',
    })
    expect(validateProfile({ ...profileDefaults, displayName: '   ' }).displayName).toBeDefined()
  })

  it('needs the website to be a host name, without a scheme or a path', () => {
    for (const website of [
      'not a host',
      'localhost',
      'https://kemo.example',
      'kemo.example/blog',
    ]) {
      expect(validateProfile({ ...profileDefaults, website })).toEqual({
        website: 'Enter a host name, such as kemo.example.',
      })
    }
    for (const website of ['kemo.example', 'docs.kemo-console.dev', 'a.io']) {
      expect(validateProfile({ ...profileDefaults, website })).toEqual({})
    }
  })
})

describe('Profile', () => {
  it('edits the draft only, then a save copies the draft to saved', () => {
    const edited = run(initialSettingsState, {
      type: 'profile/edit',
      values: { displayName: 'Ken M.', website: 'kemo.dev' },
    })
    expect(edited.draft.profile).toEqual({ displayName: 'Ken M.', website: 'kemo.dev' })
    expect(edited.saved.profile).toEqual(profileDefaults)
    expect(profileChanged(edited)).toBe(true)

    const saved = run(edited, { type: 'profile/save' })
    expect(saved.saved.profile).toEqual({ displayName: 'Ken M.', website: 'kemo.dev' })
    expect(saved.draft.profile).toEqual(saved.saved.profile)
    expect(profileChanged(saved)).toBe(false)
  })

  it('saves a chosen picture with the card', () => {
    const avatar = { name: 'me.png', url: 'blob:preview/1' }
    const edited = run(initialSettingsState, { type: 'profile/edit', values: { avatar } })
    expect(profileChanged(edited)).toBe(true)
    expect(edited.saved.profile.avatar).toBeUndefined()
    expect(run(edited, { type: 'profile/save' }).saved.profile.avatar).toEqual(avatar)
  })

  it('reset returns the draft to the last saved values and clears the errors', () => {
    const state = run(
      initialSettingsState,
      { type: 'profile/edit', values: { displayName: 'Ken M.' } },
      { type: 'profile/save' },
      { type: 'profile/edit', values: { displayName: '', website: 'not a host' } },
      { type: 'profile/save' },
    )
    expect(state.profileErrors.displayName).toBeDefined()

    const reset = run(state, { type: 'profile/reset' })
    expect(reset.draft.profile).toEqual({ ...profileDefaults, displayName: 'Ken M.' })
    expect(reset.profileErrors).toEqual({})
    expect(profileChanged(reset)).toBe(false)
  })

  it('a save with invalid fields keeps the saved values and shows the fields’ errors', () => {
    const state = run(
      initialSettingsState,
      { type: 'profile/edit', values: { displayName: '', website: 'not a host' } },
      { type: 'profile/save' },
    )
    expect(state.saved.profile).toEqual(profileDefaults)
    expect(state.profileErrors).toEqual({
      displayName: 'Enter a display name.',
      website: 'Enter a host name, such as kemo.example.',
    })
    expect(profileChanged(state)).toBe(true)
  })

  it('a display name or website containing "fail" is refused by the (mock) server', () => {
    for (const values of [{ displayName: 'Failing Ken' }, { website: 'fail.example' }]) {
      const state = run(
        initialSettingsState,
        { type: 'profile/edit', values },
        { type: 'profile/save' },
      )
      expect(state.saved.profile).toEqual(profileDefaults)
      expect(state.profileErrors).toEqual({ form: PROFILE_REFUSED })
    }
  })

  it('field errors are checked first: an invalid field is not sent to the server', () => {
    const state = run(
      initialSettingsState,
      { type: 'profile/edit', values: { displayName: 'fail', website: 'not a host' } },
      { type: 'profile/save' },
    )
    expect(state.profileErrors).toEqual({ website: 'Enter a host name, such as kemo.example.' })
  })

  it('after a failed save, an edit re-checks the fields showing an error and drops the refusal', () => {
    const invalid = run(
      initialSettingsState,
      { type: 'profile/edit', values: { displayName: '', website: 'not a host' } },
      { type: 'profile/save' },
    )
    const nameFixed = run(invalid, { type: 'profile/edit', values: { displayName: 'Ken' } })
    expect(nameFixed.profileErrors).toEqual({
      website: 'Enter a host name, such as kemo.example.',
    })
    const stillBad = run(nameFixed, { type: 'profile/edit', values: { website: 'still bad' } })
    expect(stillBad.profileErrors.website).toBeDefined()
    expect(
      run(stillBad, { type: 'profile/edit', values: { website: 'kemo.dev' } }).profileErrors,
    ).toEqual({})

    const refused = run(
      initialSettingsState,
      { type: 'profile/edit', values: { website: 'fail.example' } },
      { type: 'profile/save' },
    )
    expect(
      run(refused, { type: 'profile/edit', values: { website: 'fail.example.org' } }).profileErrors,
    ).toEqual({})
  })

  it('an edit does not show an error before the first save', () => {
    const state = run(initialSettingsState, { type: 'profile/edit', values: { displayName: '' } })
    expect(state.profileErrors).toEqual({})
  })

  it('saves the display name trimmed', () => {
    const state = run(
      initialSettingsState,
      { type: 'profile/edit', values: { displayName: '  Ken  ' } },
      { type: 'profile/save' },
    )
    expect(state.saved.profile.displayName).toBe('Ken')
    expect(state.draft.profile.displayName).toBe('Ken')
    expect(profileChanged(state)).toBe(false)
  })
})

describe('profileSaveOutcome', () => {
  // The Save button's toast reports `profileSaveOutcome` of the draft as the save lands, and the
  // reducer saves that same draft: the two must agree on every kind of draft.
  const drafts: [string, Partial<ProfileValues>][] = [
    ['a valid draft', { displayName: ' Ken M. ', website: 'kemo.dev' }],
    ['a draft with field errors', { displayName: '', website: 'not a host' }],
    ['a draft containing "fail"', { website: 'fail.example' }],
  ]
  for (const [name, values] of drafts) {
    it(`agrees with the reducer on ${name}`, () => {
      const edited = run(initialSettingsState, { type: 'profile/edit', values })
      const outcome = profileSaveOutcome(edited.draft.profile)
      const saved = run(edited, { type: 'profile/save' })
      if (outcome.ok) {
        expect(saved.saved.profile).toEqual(outcome.profile)
        expect(saved.profileErrors).toEqual({})
      } else {
        expect(saved.saved).toEqual(edited.saved)
        expect(saved.profileErrors).toEqual(outcome.errors)
      }
    })
  }

  it('saves a valid draft, and fails the other two', () => {
    expect(profileSaveOutcome({ ...profileDefaults, displayName: ' Ken ' })).toEqual({
      ok: true,
      profile: { ...profileDefaults, displayName: 'Ken' },
    })
    expect(profileSaveOutcome({ ...profileDefaults, displayName: '' })).toEqual({
      ok: false,
      errors: { displayName: 'Enter a display name.' },
    })
    expect(profileSaveOutcome({ ...profileDefaults, displayName: 'Fail' })).toEqual({
      ok: false,
      errors: { form: PROFILE_REFUSED },
    })
  })
})

describe('Appearance', () => {
  it('edits the draft only, then a save copies the draft to saved', () => {
    const values = { theme: 'dark', accent: '#2563eb', layout: 'compact', textSize: 16 } as const
    const edited = run(initialSettingsState, { type: 'appearance/edit', values })
    expect(edited.draft.appearance).toEqual(values)
    expect(edited.saved.appearance).toEqual(appearanceDefaults)
    expect(appearanceChanged(edited)).toBe(true)

    const saved = run(edited, { type: 'appearance/save' })
    expect(saved.saved.appearance).toEqual(values)
    expect(appearanceChanged(saved)).toBe(false)
  })

  it('reset returns the draft to the last saved values', () => {
    const state = run(
      initialSettingsState,
      { type: 'appearance/edit', values: { layout: 'wide' } },
      { type: 'appearance/save' },
      { type: 'appearance/edit', values: { theme: 'light', textSize: 18 } },
      { type: 'appearance/reset' },
    )
    expect(state.draft.appearance).toEqual({ ...appearanceDefaults, layout: 'wide' })
    expect(appearanceChanged(state)).toBe(false)
  })

  it('keeps the text size between 12 and 18 px', () => {
    const edit = (textSize: number) =>
      run(initialSettingsState, { type: 'appearance/edit', values: { textSize } }).draft.appearance
        .textSize
    expect(edit(11)).toBe(12)
    expect(edit(19)).toBe(18)
    expect(edit(15)).toBe(15)
  })

  it('a Profile save leaves Appearance alone, and the other way round', () => {
    const state = run(
      initialSettingsState,
      { type: 'profile/edit', values: { displayName: 'Ken M.' } },
      { type: 'appearance/edit', values: { theme: 'dark' } },
      { type: 'profile/save' },
    )
    expect(state.saved.appearance).toEqual(appearanceDefaults)
    expect(appearanceChanged(state)).toBe(true)
    const both = run(state, { type: 'appearance/save' })
    expect(both.saved.profile.displayName).toBe('Ken M.')
    expect(both.saved.appearance.theme).toBe('dark')
  })
})
