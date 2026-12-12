# Settings demo

A five-tab Settings page for the preview app, built to exercise the Park UI components that the earlier example families do not use: inputs with addons, an editable field, a file upload with an avatar and an image, clipboards, a pin input, a hover card, a popover, toggle groups, a color picker, a radio card group, a slider, a combobox, date pickers, an accordion of switches, a collapsible, a radio group, a rating group, a confirm dialog and toasts. It lives only in `apps/preview` and is not exported from `@kenmoini/ui`. Copy what you need from it; do not import it.

Screenshots: [gallery](gallery/README.md#settings-demo).

| Tab           | Route                     | What it holds                                                                                                                                                      |
| ------------- | ------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Profile       | `/settings`               | A picture upload, an editable display name, a read-only user ID with Copy, and a website with an `https://` addon                                                  |
| Appearance    | `/settings/appearance`    | Theme, accent colour, layout cards, a text size slider and a preview strip                                                                                         |
| Security      | `/settings/security`      | Two-step verification (a six-digit code beside recovery codes to copy) and the sessions: each device's details in a hover card, and Sign out on every other device |
| Notifications | `/settings/notifications` | Delivery (channels, time zone, a "Pause until" date) and an accordion of switches for deployments, incidents and access changes                                    |
| Data          | `/settings/data`          | An audit-trail export over a date range with presets and advanced options, a rating and Send, and a confirmed Delete workspace                                     |

## How it is built

- The route is `apps/preview/src/app/settings/[[...tab]]/page.tsx`. Its layout,
  `apps/preview/src/app/settings/layout.tsx`, mounts `SettingsShell`
  (`apps/preview/src/components/settings/settings-shell.tsx`): the console frame, the page header, the
  tab strip and the reducer with its context. They sit above the page because Next remounts a page when
  its params change, so state held in the page would reset on every tab switch. That is what keeps a
  draft and every setting you have picked (the Export card's advanced options too) while you move
  between tabs. Three transient things live in their own component and reset on a tab change: typed
  verification digits, a half-picked date range and whether Advanced options is open. A reload resets
  everything. The page renders `SettingsDemo`
  (`settings-demo.tsx`), which picks the tab's component from the URL.
- State is one reducer, `apps/preview/src/lib/settings-reducer.ts`, over the mock data in
  `apps/preview/src/lib/mock-settings.ts`. Each tab is a client component in
  `apps/preview/src/components/settings/`; it reads the state through the shell's `useSettings` hook
  and sends actions to the reducer.
- Three actions that can be refused have a pure outcome function in the reducer module:
  `profileSaveOutcome` (Profile save), `twoStepOutcome` (the verification code) and
  `notificationsOutcome` (a change on the Notifications tab). The reducer uses each to decide what to
  change and the tab uses the same one to decide what to tell the visitor, so the two cannot disagree.
  The picture check is not one of them: it is the file upload's own size and type options in
  `profile-tab.tsx`. The export range is checked by a private `isRange` in the reducer.
- Toasts go through the preview's `notify` and `notifyTask` helpers over Park's `toaster`. Every toast
  lasts five seconds and has a close button, except the loading toast: it has none and stays until
  its work ends, then turns into a success or an error toast (a new one, if it was dismissed with
  Escape meanwhile). `notifyTask` rethrows a failure after its error toast, so its caller catches.
- The Security tab sets the code and the recovery codes side by side from `sm` up (the recovery
  codes truncate) and stacks them below. A session's name opens its hover card on hover or focus,
  and a click or tap toggles it, so a touch screen reaches the details too.

## Failure paths

The demo fails on purpose, without a network. The first list is what a visitor can trigger. The
second is the reducer's guards: the controls never let a visitor reach them, but they keep the
reducer total, and its unit tests cover them. The words are the ones the page shows.

### What a visitor can trigger

Profile (Save; a refused save changes nothing, and the toast is titled "Could not save profile"):

- A display name that is empty or blank: "Enter a display name." under the field.
- A website that is not a bare host name (a scheme, a port, a path or a single word): "Enter a host
  name, such as kemo.example." under the field.
- "fail" in the display name or the website, in any case: the card shows "Could not save your profile:
  the demo refuses a display name or website that contains "fail"." A bare "fail" in Website is a
  single word, so it gets the host-name error first; `fail.example` reaches the refusal.
- A picture that is not a PNG or JPEG, or is over 2 MB: "Use a PNG or JPEG up to 2 MB." under the drop
  zone. Two files at once: "Choose one picture."

Security:

- A verification code that ends in `0`: the toast "Could not turn on two-step verification" and, in
  the card, "That code is not right. Check your authenticator app and try again." The boxes clear.

The Export card has no failure a visitor can trigger: Export is off until a range with both ends is
picked, and the mock export always succeeds.

### Guards behind the controls

- Security: a code shorter than six digits would get "Enter the six digits from your authenticator
  app." Turn on stays off until all six boxes hold digits, so it is never sent.
- Notifications (each refusal would be the toast "Not saved" with the reason as its description, and
  nothing would change):
  - A "Pause until" day before 5 Dec 2026: "Pick a day from 5 Dec 2026 onwards." The calendar greys
    out earlier days, and the date picker moves a typed earlier day to 5 Dec 2026: typing
    `12/01/2026` and leaving the field shows `12/05/2026` and saves it, with the toast "Paused until
    5 Dec 2026".
  - A time zone that is not in the list: "Choose a time zone from the list." The combobox offers only
    the list, and leaving it with words typed but nothing chosen shows the saved zone again.

## What it is not

- Nothing persists: there is no storage, and a reload returns to the mock data.
- Nothing uploads or exports: the picture is shown from a browser object URL and the export only
  reports "Export ready".
- Delete workspace deletes nothing: confirming only shows the toast "Nothing was deleted. This is a
  demo."
- Sign out only removes a row from the in-memory session list. The current device has no Sign out.
- The Appearance controls change the preview strip on that tab, not the console around it.
- The demo's today is fixed at 5 December 2026 (UTC), so the date pickers and the screenshots do not depend on the day.
