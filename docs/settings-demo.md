# Settings demo

A five-tab Settings page for the preview app, built to exercise the Park UI components that the earlier example families do not use: inputs with addons, an editable field, a file upload, a pin input, a segment group, a radio card group, a color picker, a slider, a select, date pickers, toggle groups, an accordion of switches, a rating group, dialogs and toasts. It lives only in `apps/preview` and is not exported from `@kemo/ui`. Copy what you need from it; do not import it.

Screenshots: [gallery](gallery/README.md#settings-demo).

| Tab           | Route                     | What it holds                                                                                                                   |
| ------------- | ------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| Profile       | `/settings`               | A picture upload, an editable display name, a read-only user ID with Copy, and a website with an `https://` addon               |
| Appearance    | `/settings/appearance`    | Theme, accent colour, layout cards, a text size slider and a preview strip                                                      |
| Security      | `/settings/security`      | Two-step verification (a six-digit code and recovery codes) and the list of sessions, each with Sign out                        |
| Notifications | `/settings/notifications` | Delivery (channels, time zone, a "Pause until" date) and an accordion of switches for deployments, incidents and access changes |
| Data          | `/settings/data`          | An audit-trail export over a date range with presets, a rating and Send, and a confirmed Delete workspace                       |

## How it is built

- The route is `apps/preview/src/app/settings/[[...tab]]`; its layout mounts `SettingsDemo`
  (`apps/preview/src/components/settings/settings-demo.tsx`), so the state lives above the tabs. Moving
  between tabs keeps a draft; a reload resets everything.
- State is one reducer, `apps/preview/src/lib/settings-reducer.ts`, over the mock data in
  `apps/preview/src/lib/mock-settings.ts`. Each tab is a client component in the same folder as the
  shell and sends actions to it.
- An action that can be refused (a save, a code check, an upload, a date range) has one pure outcome
  function. The reducer uses it to decide what to change and the tab uses it to decide what to tell
  the visitor, so the two cannot disagree.
- Toasts go through the preview's `notify` and `notifyTask` helpers over Park's `toaster`. Every toast
  can be closed and lasts five seconds; a loading toast always resolves into a success or an error.

## Failure paths

These are on purpose, so each error state can be seen without a network:

- "fail" in the display name or the website: the save is refused inline and by toast, and nothing is saved.
- A verification code that ends in `0` is refused.
- A picture over 2 MB, or two files at once, is rejected with a message that names the reason.
- An export range that starts before 5 December 2026 cannot be exported.

## What it is not

- Nothing persists: there is no storage, and a reload returns to the mock data.
- Nothing uploads or exports: the picture is read in the browser and the export only reports success.
- The Appearance controls change the preview strip on that tab, not the console around it.
- The demo's today is fixed at 5 December 2026 (UTC), so the date pickers and the screenshots do not depend on the day.
