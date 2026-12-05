import { describe, expect, it } from 'vitest'
import {
  appearanceDefaults,
  dataDefaults,
  eventGroups,
  notificationDefaults,
  profileDefaults,
  type ProfileValues,
  securityDefaults,
  SETTINGS_TODAY,
  settingsTabs,
  tabHref,
  timeZones,
} from './mock-settings'
import {
  addDays,
  appearanceChanged,
  CODE_INCOMPLETE,
  CODE_REFUSED,
  formatDay,
  formatSignedIn,
  initialSettingsState,
  lastDaysRange,
  type NotificationsPatch,
  notificationsOutcome,
  PAUSE_REFUSED,
  pickedDay,
  PROFILE_REFUSED,
  profileChanged,
  profileSaveOutcome,
  type SettingsAction,
  type SettingsState,
  settingsReducer,
  TIME_ZONE_REFUSED,
  twoStepOutcome,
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

describe('the seed of the other tabs', () => {
  it('starts with two-step verification off, three sessions and one of them current', () => {
    expect(initialSettingsState.security).toEqual(securityDefaults)
    expect(securityDefaults.twoStep).toBe(false)
    expect(securityDefaults.sessions).toHaveLength(3)
    expect(securityDefaults.sessions.filter((session) => session.current)).toHaveLength(1)
  })

  it('pauses notifications until a day after today, and holds a full export range', () => {
    expect(initialSettingsState.notifications).toEqual(notificationDefaults)
    expect(notificationDefaults.pauseUntil).toBe('2026-12-12')
    expect(notificationDefaults.pauseUntil > SETTINGS_TODAY).toBe(true)
    expect(timeZones).toContain(notificationDefaults.timeZone)
    expect(initialSettingsState.data).toEqual(dataDefaults)
    expect(dataDefaults.range).toEqual({ from: '2026-11-01', to: '2026-11-30' })
    expect(dataDefaults.stars).toBe(0)
    expect(dataDefaults.delimiter).toBe('comma')
    expect(dataDefaults.systemEvents).toBe(false)
  })

  it('has a switch for every event the accordion lists, and nothing else', () => {
    const ids = eventGroups.flatMap((group) => group.events.map((event) => event.id))
    expect(new Set(ids).size).toBe(ids.length)
    expect(Object.keys(notificationDefaults.events).sort()).toEqual([...ids].sort())
  })
})

describe('Security: two-step verification', () => {
  it('a code ending in 0 is refused: two-step verification stays off', () => {
    expect(twoStepOutcome('123450')).toEqual({ ok: false, error: CODE_REFUSED })
    const state = run(initialSettingsState, { type: 'security/verify', code: '123450' })
    expect(state.security.twoStep).toBe(false)
  })

  it('any other six-digit code turns it on', () => {
    expect(twoStepOutcome('123456')).toEqual({ ok: true })
    const state = run(initialSettingsState, { type: 'security/verify', code: '123456' })
    expect(state.security.twoStep).toBe(true)
  })

  it('a code that is not six digits is refused', () => {
    for (const code of ['', '12345', '1234567', '12a456', ' 23456']) {
      expect(twoStepOutcome(code)).toEqual({ ok: false, error: CODE_INCOMPLETE })
      expect(run(initialSettingsState, { type: 'security/verify', code }).security.twoStep).toBe(
        false,
      )
    }
  })

  it('turn off turns it off again', () => {
    const state = run(
      initialSettingsState,
      { type: 'security/verify', code: '987654' },
      { type: 'security/turnOff' },
    )
    expect(state.security.twoStep).toBe(false)
  })

  // The Turn on button's toast reports `twoStepOutcome` of the code it sends, and the reducer
  // applies that same code: the two must agree.
  for (const code of ['123456', '123450', '12345']) {
    it(`the toast and the reducer agree on ${code}`, () => {
      const outcome = twoStepOutcome(code)
      const state = run(initialSettingsState, { type: 'security/verify', code })
      expect(state.security.twoStep).toBe(outcome.ok)
    })
  }
})

describe('Security: sessions', () => {
  const [current, other, third] = securityDefaults.sessions

  it('sign out removes that session and keeps the others in order', () => {
    const state = run(initialSettingsState, { type: 'security/signOut', sessionId: other!.id })
    expect(state.security.sessions.map((session) => session.id)).toEqual([current!.id, third!.id])
  })

  it('never removes the current session', () => {
    expect(current!.current).toBe(true)
    const state = run(initialSettingsState, { type: 'security/signOut', sessionId: current!.id })
    expect(state.security.sessions).toEqual(securityDefaults.sessions)
  })

  it('an unknown session changes nothing', () => {
    const state = run(initialSettingsState, { type: 'security/signOut', sessionId: 'nope' })
    expect(state.security.sessions).toEqual(securityDefaults.sessions)
  })

  it('formats the sign-in time as an absolute UTC time', () => {
    expect(current!.signedInAt).toBe('2026-12-02T09:14:00Z')
    expect(formatSignedIn(current!.signedInAt)).toBe('2 Dec 2026, 09:14 UTC')
    expect(formatSignedIn('2026-01-09T23:05:00Z')).toBe('9 Jan 2026, 23:05 UTC')
  })
})

describe('Notifications', () => {
  const set = (patch: NotificationsPatch) =>
    run(initialSettingsState, { type: 'notifications/set', patch }).notifications

  it('saves the channels, in a fixed order and without repeats', () => {
    expect(set({ channels: ['sms', 'email', 'sms'] }).channels).toEqual(['email', 'sms'])
    expect(set({ channels: [] }).channels).toEqual([])
  })

  it('saves a time zone from the list and refuses any other', () => {
    expect(set({ timeZone: 'Asia/Tokyo' }).timeZone).toBe('Asia/Tokyo')
    expect(notificationsOutcome(notificationDefaults, { timeZone: 'Mars/Olympus' })).toEqual({
      ok: false,
      error: TIME_ZONE_REFUSED,
    })
    expect(set({ timeZone: 'Mars/Olympus' })).toEqual(notificationDefaults)
  })

  it('pauses until today or a later day', () => {
    expect(set({ pauseUntil: SETTINGS_TODAY }).pauseUntil).toBe('2026-12-05')
    expect(set({ pauseUntil: '2027-01-10' }).pauseUntil).toBe('2027-01-10')
  })

  it('refuses a pause-until day before today, or no day at all', () => {
    for (const pauseUntil of ['2026-12-04', '2025-12-31', '', '2026-02-30', 'soon']) {
      expect(notificationsOutcome(notificationDefaults, { pauseUntil })).toEqual({
        ok: false,
        error: PAUSE_REFUSED,
      })
      expect(set({ pauseUntil })).toEqual(notificationDefaults)
    }
  })

  it('switches one event and leaves the others alone', () => {
    const events = set({ events: { rolloutFails: false } }).events
    expect(events).toEqual({ ...notificationDefaults.events, rolloutFails: false })
  })

  it('ignores an event it does not know', () => {
    expect(set({ events: { nope: true } }).events).toEqual(notificationDefaults.events)
  })

  it('a refused change leaves every other notification setting as it was', () => {
    const state = run(
      initialSettingsState,
      { type: 'notifications/set', patch: { channels: ['sms'] } },
      { type: 'notifications/set', patch: { channels: ['email'], pauseUntil: '2026-12-01' } },
    )
    expect(state.notifications.channels).toEqual(['sms'])
  })
})

describe('Data', () => {
  it('counts days on ISO dates, across months and years', () => {
    expect(addDays('2026-12-05', -6)).toBe('2026-11-29')
    expect(addDays('2026-12-05', -29)).toBe('2026-11-06')
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01')
    expect(addDays('2028-03-01', -1)).toBe('2028-02-29')
  })

  it('the presets end today: "Last 7 days" and "Last 30 days"', () => {
    expect(lastDaysRange(7)).toEqual({ from: '2026-11-29', to: '2026-12-05' })
    expect(lastDaysRange(30)).toEqual({ from: '2026-11-06', to: '2026-12-05' })
  })

  it('setRange with a preset gives the expected ISO dates', () => {
    const state = run(initialSettingsState, { type: 'data/setRange', range: lastDaysRange(7) })
    expect(state.data.range).toEqual({ from: '2026-11-29', to: '2026-12-05' })
    const longer = run(state, { type: 'data/setRange', range: lastDaysRange(30) })
    expect(longer.data.range).toEqual({ from: '2026-11-06', to: '2026-12-05' })
  })

  it('keeps an incomplete range as none, and refuses a range that ends before it starts', () => {
    expect(run(initialSettingsState, { type: 'data/setRange', range: null }).data.range).toBe(null)
    for (const range of [
      { from: '2026-11-30', to: '2026-11-01' },
      { from: '2026-11-01', to: 'later' },
    ]) {
      expect(run(initialSettingsState, { type: 'data/setRange', range }).data.range).toEqual(
        dataDefaults.range,
      )
    }
  })

  it("the export's options are kept in the state: a listed delimiter, and system events", () => {
    const state = run(
      initialSettingsState,
      { type: 'data/setDelimiter', delimiter: 'semicolon' },
      { type: 'data/setSystemEvents', on: true },
    )
    expect(state.data.delimiter).toBe('semicolon')
    expect(state.data.systemEvents).toBe(true)
    expect(run(state, { type: 'data/setSystemEvents', on: false }).data.systemEvents).toBe(false)
    // Another change to the export keeps them.
    const later = run(
      state,
      { type: 'data/setRange', range: lastDaysRange(7) },
      { type: 'data/rate', stars: 3 },
    )
    expect(later.data.delimiter).toBe('semicolon')
    expect(later.data.systemEvents).toBe(true)
  })

  it('refuses a delimiter the export does not list', () => {
    const state = run(initialSettingsState, { type: 'data/setDelimiter', delimiter: 'pipe' })
    expect(state).toBe(initialSettingsState)
  })

  it('a rating is a whole number of stars from 0 to 5', () => {
    const rate = (stars: number) =>
      run(initialSettingsState, { type: 'data/rate', stars }).data.stars
    expect(rate(4)).toBe(4)
    expect(rate(0)).toBe(0)
    expect(rate(7)).toBe(5)
    expect(rate(-1)).toBe(0)
    expect(rate(2.6)).toBe(3)
  })
})

describe('formatDay', () => {
  it('writes an ISO date as day, short month and year', () => {
    expect(formatDay('2026-12-12')).toBe('12 Dec 2026')
    expect(formatDay('2026-01-05')).toBe('5 Jan 2026')
  })
})

describe('pickedDay', () => {
  it('keeps the day of what the date picker gives: a date, or a date-time', () => {
    expect(pickedDay({ toString: () => '2026-12-12' })).toBe('2026-12-12')
    expect(pickedDay({ toString: () => '2026-12-12T00:00:00+00:00[UTC]' })).toBe('2026-12-12')
  })
})
