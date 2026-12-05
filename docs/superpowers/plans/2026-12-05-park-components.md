# Remaining Park Components Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Sync the 21 remaining Park UI components, show all 63 on nine navigable reference pages, and put the new ones to work in a five-tab console Settings demo, closing the dropdown-layering and static-extraction gaps on the way.

**Architecture:** Port transforms land first and re-port the existing recipes with no new component; then eight small sync batches, each with the transforms and render tests it needs. The preview then gets a group registry that drives nine reference pages (tabs plus an "On this page" rail) and a preview-only Settings demo whose state lives in a reducer above a `[[...tab]]` route. Synced files are only ever changed through `scripts/park-ui/port.mjs`.

**Tech Stack:** React 19, Next.js 16 App Router, Panda CSS 2.5, Ark UI 5.40 / Park UI registry, Vitest + Testing Library (jsdom), `node --test` for the scripts, Playwright.

**Spec:** `docs/superpowers/specs/2026-12-05-park-components-design.md` (its "Our calls" are binding). It builds on `docs/superpowers/specs/2026-12-04-example-families-roadmap.md` and `docs/shared-pieces.md`.

## Global Constraints

- **Synced files are never hand-edited:** `packages/ui/src/components/ui/**` (except `password-input.tsx`), `src/theme/recipes/**`, `src/theme/colors/**`, `global-css.ts`, `conditions.ts`, `text-styles.ts`. Every change to them comes from `make park-ui-add` or `make park-ui-port`. After a sync task, `node scripts/park-ui/sync.mjs port` must leave `git status` unchanged.
- Sync command: `make park-ui-add COMPONENTS="a b"` (needs the network, so the sandbox is disabled), then `pnpm format`. npm dependencies the sync prints are already installed; `@/components` is an alias, not a package. No new dependencies in the library or the preview.
- A port transform is an exported function in `scripts/park-ui/port.mjs`, called from `portSource` by file name, idempotent, with a case in `scripts/park-ui/port.test.mjs` written first from the registry's real text (fetch `https://park-ui.com/registry/react/<id>.json`) and a line in `docs/park-ui.md`'s transform list.
- **If a registry file does not contain what a task's mapping table expects, stop and report**; do not invent a different mapping.
- Inside `packages/ui/src/**`: relative styled-system imports, Park components from `components/ui`, tokens only, static style props (a variant is a `cva` or a conditional between literal values), `'use client'` on every file with hooks. Shared modules never import `pages/**`.
- The preview imports the library only from the `@kemo/ui` root and its own modules through `@/`. It cannot import `react-hook-form`, `zod` or `@ark-ui/react`.
- New public names: add value names to `PUBLIC` in `packages/ui/src/public-exports.test.ts` and type names to `packages/ui/src/public-types.test.ts`, in sorted position; never remove one.
- Exactly one `h1` per page. A control whose callback is absent is not rendered. No state shown by colour alone. Focus returns to where it came from after a dialog or popover closes.
- Determinism: no `Math.random`, no wall clock in mocks or reducers. The demo's today is `2026-12-05` (UTC). Every date picker holds a value; no test or screenshot depends on an open calendar's "today" marker.
- Every toast the preview fires is closable and lasts five seconds; a loading toast always resolves.
- **Check chain before every commit:** `pnpm --filter @kemo/ui lib && pnpm test && pnpm typecheck && pnpm lint && pnpm format:check`.
- **E2E:** tasks that touch `apps/preview` or a recipe run `pnpm build && pnpm test:e2e` (built preview on :3100, sandbox disabled). The owner's dev server on :3000 is never stopped. E2E and gallery never run at the same time.
- New e2e specs use `guardErrors`, `hydrated` and `open` from `apps/preview/e2e/helpers.ts`.
- **Visual baseline:** before Task 1 the controller captures the gallery of every family from the pre-phase commit in a scratch copy and keeps it in the plan's workspace. "Unchanged" below means byte-identical to that baseline.
- Stage by explicit path only; one commit per task on `main`; no push.

## Review Focus

1. **A synced file that differs from what the sync would write.** Pinned in every sync task: re-running the port leaves the tree unchanged.
2. **A toast covering the preview panel's trigger** blocks a later click in the same test. Tests dismiss the toast (its close button) before using the panel. Pinned in Tasks 9 and 17.
3. **An overlay opened inside the mobile nav Drawer** must sit above it. Pinned in Task 1.
4. **Settings state** must survive a tab change, reset on reload, and not leak between tests. Pinned in Tasks 15 and 17.
5. **A date before the demo's today** must be unselectable whatever the real date is. Pinned in Tasks 16 and 17 with a picker that holds a fixed value.
6. **Focus after a confirmation closes** (Sign out popover, Delete dialog): it returns to the sessions list or the trigger, not to `body`. Pinned in Task 17.
7. **An installed component with no reference section.** Pinned by the registry test in Task 11 and the page test in Task 14.
8. **An existing page that looks different.** Pinned by the baseline comparison in Task 18.

---

### Task 1: Dropdown layering transform

**Files:**

- Modify: `scripts/park-ui/port.mjs`, `scripts/park-ui/port.test.mjs`, `docs/park-ui.md`, `docs/known-issues.md`
- Modify (through `make park-ui-port` only): `packages/ui/src/theme/recipes/select.ts`, `menu.ts`
- Modify: `packages/ui/src/components/forms/form-fields.tsx`, `packages/ui/src/widgets/data-table/data-table-filters.tsx` and the tests whose comments describe the workaround (`form-fields.test.tsx`, `data-table.test.tsx`), `apps/preview/src/components/console/console-frame.tsx`
- Test: `apps/preview/e2e/smoke.spec.ts` (one new test)

**Interfaces:**

- Produces: `raiseDropdownLayer(source: string): string` — `zIndex: 'dropdown'` → `zIndex: 'popover'` and `'zIndex.dropdown'` → `'zIndex.popover'`, either quote style, idempotent. `portSource` applies it to every file under `/theme/recipes/`.
- Removes: `zIndex="popover"` on `Select.Content` in the two library files, and `DemoSelect`'s `raised` prop and its use in `console-frame.tsx`.

- [ ] **Step 1: Write the failing node tests**: `select`-style input (`zIndex: 'dropdown'`) and `menu`-style input (`'--menu-z-index': 'zIndex.dropdown'`) are rewritten; a second pass changes nothing; a non-recipe path is untouched by `portSource`.
- [ ] **Step 2: Run** `pnpm test:scripts` — Expected: FAIL.
- [ ] **Step 3: Implement**, run `make park-ui-port`, confirm only `select.ts` and `menu.ts` changed among synced files, then remove the three workarounds.
- [ ] **Step 4: Write the e2e test** "a select inside the mobile nav drawer opens above it": at 375×812 on `/dashboard`, open the navigation drawer, open the workspace select, click an option, expect the trigger to show it.
- [ ] **Step 5: Run** the check chain, then `pnpm build && pnpm test:e2e` — Expected: PASS (198).
- [ ] **Step 6: Docs**: add the transform to `docs/park-ui.md`; delete row H1 and the layering clause of P4 in `docs/known-issues.md` (P4 keeps "`Alert.Indicator` has no children slot").
- [ ] **Step 7: Commit** — `git commit -m "fix(scripts): dropdown recipes stack above the drawer through a port transform"` (stage every path above).

## Sync batch procedure (Tasks 2–9)

Every sync task follows these steps; its own section gives the components, transforms, render assertions
and commit message.

- [ ] **Step 1: Write failing node tests** for the task's transforms (skip when it has none), from the registry's text.
- [ ] **Step 2: Run** `pnpm test:scripts` — Expected: FAIL (or skip when there is no transform).
- [ ] **Step 3: Implement the transforms**, then `make park-ui-add COMPONENTS="…"` and `pnpm format`. Run `node scripts/park-ui/sync.mjs port` again: `git status` must not change.
- [ ] **Step 4: Write a render test per component** at `packages/ui/src/components/ui/<id>.test.tsx`: the smallest valid composition mounts without a console error and exposes what the task's "Render tests" line names.
- [ ] **Step 5: Add the names** to `PUBLIC` and `public-types.test.ts`. Add an ESLint per-file override only if the task says so.
- [ ] **Step 6: Run** the check chain; `pnpm build && pnpm test:e2e` — Expected: PASS, no existing count changes.
- [ ] **Step 7: Commit** with the task's message, staging the new files, the two barrels the sync edits (`components/ui/index.ts`, `theme/recipes/index.ts`), the script files and the two guards.

### Task 2: Sync popover and hover card

- **Components:** `popover`, `hover-card`. **Transforms:** none.
- **Render tests:** a trigger button opens a `dialog` named by its title; hovering a trigger shows the card's content.
- Add a known-issues note for Task 18: the registry's `popover` wraps `Popover.Root` as its `RootProvider`; left as synced.
- **Commit:** `feat(ui): popover and hover card`

### Task 3: Sync collapsible, splitter, carousel and accordion

- **Components:** `collapsible`, `splitter`, `carousel`, `accordion`.
- **Transforms:** `accordionFocusRing(source)` → `accordion.ts`: `'colorPalette.focusRing'` → `'colorPalette.solid.bg'`.
- **Render tests:** a trigger toggles `aria-expanded`; two panels with a `separator` between them (`Splitter.Root` needs `panels`); a `region` with Next and Previous buttons (`Carousel.Root` needs `slideCount`); item triggers with `aria-expanded`.
- **Commit:** `feat(ui): collapsible, splitter, carousel and accordion`

### Task 4: Sync input addon, pin input, editable and clipboard

- **Components:** `input-addon`, `pin-input`, `editable`, `clipboard`. **Transforms:** none.
- **Render tests:** the addon's text; six textboxes; a preview that becomes a textbox on click; a Copy button.
- **Commit:** `feat(ui): input addon, pin input, editable and clipboard`

### Task 5: Sync toggle group, rating group, radio cards and slider

- **Components:** `toggle-group`, `rating-group`, `radio-card-group`, `slider`.
- **Transforms:**
  - `radioCardSubtleBorder(source)` → `radio-card-group.ts`: `'gray.subtle.border'` → `'gray.outline.border'`.
  - `sliderRing(source)` → `slider.ts`: `ringColor: 'colorPalette.solid'` → `ringColor: 'colorPalette.solid.bg'`, and the `ringOffsetColor` line is removed.
  - `sliderOrientation(source)` → `slider.tsx`: `Slider.Root` forwards `orientation` to Ark the way `segment-group.tsx` does. Only if it is a `forwardProps` addition; otherwise skip it and note a known-issues row for Task 18 (the reference page then shows a horizontal slider only).
- **Render tests:** buttons with `aria-pressed`; a `radiogroup` of five; radio cards as `radio`s; a `slider` with its value.
- **Commit:** `feat(ui): toggle group, rating group, radio cards and slider`

### Task 6: Sync display value and image

- **Components:** `display-value`, `image`.
- **Transforms:** `imageInlineFit(source)` → `image.tsx`: the runtime `fit` and `align` values move from style props to an inline `style` (`objectFit`, `objectPosition`).
- **Render tests:** the value, or its fallback text when the value is empty; an `img` whose inline `objectFit` is `cover` for `fit="cover"`.
- **Commit:** `feat(ui): display value and image`

### Task 7: Sync combobox, date picker and color picker

- **Components:** `combobox`, `date-picker`, `color-picker`.
- **Transforms:**
  - `pickerKeyframes(source)` → `date-picker.ts`, `color-picker.ts`: `fadeIn` → `fade-in` and `fadeOut` → `fade-out` inside `animation` strings.
  - `datePickerTokens(source)` → `date-picker.ts`: `'colorPalette.solid'` → `'colorPalette.solid.bg'`, `'colorPalette.contrast'` → `'colorPalette.solid.fg'`.
  - `colorPickerVars(source)` → `color-picker.ts`: `var(--colors-border-emphasized)` → `var(--colors-border)`, `var(--colors-bg-default)` → `var(--colors-canvas)`.
- **Also:** `packages/ui/src/index.ts` re-exports `parseColor` (from `@ark-ui/react/color-picker`) and `parseDate` (from `@ark-ui/react/date-picker`) beside `createListCollection`; a test parses `'#7c3aed'` and `'2026-12-05'` with them; both names join `PUBLIC`.
- **Render tests:** a `combobox`; a date input and a trigger that opens a `dialog` holding a grid; a color trigger and a hex textbox.
- **Commit:** `feat(ui): combobox, date picker and color picker`

### Task 8: Sync file upload

- **Components:** `file-upload`.
- **Transforms:** `fileUploadFixes(source)` → `file-upload.tsx`: the `@/components/ui` import becomes the relative `./span`; `acceptedFiles[0].name` is guarded for `noUncheckedIndexedAccess`; the empty `interface … extends …` becomes a type alias (so no ESLint override is needed).
- **Render tests:** a dropzone and a "choose file" trigger; an accepted file is listed by name.
- **Commit:** `feat(ui): file upload`

### Task 9: Sync toast and mount it in the preview

- **Components:** `toast`. **Transforms:** none.
- **Render tests:** `toaster.create({ title: 'Saved', type: 'success' })` with `<Toaster />` mounted shows a `status` containing "Saved".
- **Preview, same commit:**
  - Create `apps/preview/src/lib/notify.ts`: `notify(input: { title: string; description?: string; type?: 'info' | 'success' | 'warning' | 'error' }): void`, which calls `toaster.create` with `closable: true` and `duration: 5000`; and `notifyTask<T>(work: Promise<T>, text: { loading: string; success: string; error: string }): Promise<T>`, a loading toast that resolves to a success or error toast.
  - `apps/preview/src/app/layout.tsx` mounts `<Toaster />` inside the theme provider.
  - Note a known-issues row for Task 18 (preview chrome): toasts sit over the preview panel's trigger while they show.
- **Commit:** `feat(ui): toast, mounted once in the preview`

### Task 10: Static extraction for dialogs and form fields (L13)

**Files:**

- Modify: `packages/ui/panda.config.ts`, `packages/ui/src/panda-manifest.test.ts`, `packages/ui/src/components/dialogs/entity-dialog.tsx`, `packages/ui/src/pages/access/entity-tab.tsx`, `docs/consuming.md`, `docs/known-issues.md`

**Interfaces:**

- `panda.config.ts`: `slotRecipes.dialog.jsx` gains `'EntityDialog'`; `recipes.input.jsx` gains the form fields that spread `Input` props (`TextField`, `PasswordField` and any other in `components/forms/form-fields.tsx` that does), in the same way `trackedRecipes.button` is built.
- `entity-dialog.tsx` and `entity-tab.tsx`: wherever a dialog `size` is a runtime value, it becomes a conditional between the literal sizes of the dialog recipe. Rendered classes do not change.
- `panda-manifest.test.ts`: a row asserting `dialog__content--size_lg` (and every other size the Access page renders) is recorded; a second test reads `dist/panda/preset.mjs` and asserts the dialog recipe's tracked names include `EntityDialog` and the input recipe's include the form fields.

- [ ] **Step 1: Write the failing manifest tests.**
- [ ] **Step 2: Run** `pnpm --filter @kemo/ui lib && pnpm --filter @kemo/ui exec vitest run src/panda-manifest.test.ts` — Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** the check chain, then `pnpm build && pnpm test:e2e` — Expected: PASS.
- [ ] **Step 5: Docs**: rewrite the paragraph in `docs/consuming.md` that names the two exceptions (they are closed); delete row L13.
- [ ] **Step 6: Commit** — `git commit -m "fix(ui): dialog sizes and form-field input props are extracted statically"`.

### Task 11: Reference pages framework

**Files:**

- Create: `apps/preview/src/lib/component-groups.ts`, `apps/preview/src/lib/component-groups.test.ts`, `apps/preview/src/components/reference/{reference-shell.tsx,component-section.tsx}`, `apps/preview/src/app/components/page.tsx` (redirect), route folders for `pickers`, `overlays`, `navigation`, `data-display`, `layout`
- Modify: `apps/preview/src/app/components/layout.tsx`, the four existing `page.tsx` files, `apps/preview/src/lib/panel-sections.ts`
- Test: `apps/preview/e2e/components.spec.ts` (first part)

**Interfaces:**

- Produces:
  - `componentGroups: readonly ComponentGroup[]` where `ComponentGroup = { id: string; tab: string; title: string; sections: { title: string; exports: string[] }[] }`, the nine groups in the spec's order with the spec's contents. `sectionId(title: string): string` (kebab case).
  - `ReferenceShell({ group, children })`: the column, the `h1` "Components", the context line, a `RouteTabs` over the nine groups (`tabHref = (id) => '/components/' + id`, Next `Link`), and an `OnThisPage` rail from the group's sections (level 2), hidden below `lg`.
  - `ComponentSection({ title, children })`: `<section>` with `<h2 id={sectionId(title)}>`; replaces the preview's `Section` on these pages.
  - Each route exports `metadata.title = '<Tab> · Components'`.
- The existing sections keep their examples; Badge's section moves to `data-display`. The five new routes render the sections that already exist for their group and nothing else yet.
- The panel's Components section is built from `componentGroups`.

- [ ] **Step 1: Write the failing node test** `component-groups.test.ts`: read `packages/ui/src/components/ui/index.ts` as text, collect every exported name (`export * as X`, `export { A, B }`, `export { type T }` types excluded); every name is in the `exports` of exactly one section; no section lists a name that is not exported; section titles are unique; `sectionId` values are unique.
- [ ] **Step 2: Run** `pnpm --filter @kemo/preview test` — Expected: FAIL.
- [ ] **Step 3: Implement** the registry (complete for all 63 components), the shell, the routes and the redirect.
- [ ] **Step 4: Write e2e** (`components.spec.ts`): the nine routes return 200 with one `h1` "Components", no console errors and no sideways scroll at 375px; the tab strip has nine links and marks the current one; `/components` redirects to `/components/buttons`; `/components/nope` is a 404; the panel's Components section lists the nine.
- [ ] **Step 5: Run** the check chain, `pnpm build && pnpm test:e2e` — Expected: PASS. The old smoke test "component pages show every Park component" still passes; it is removed in Task 14.
- [ ] **Step 6: Commit** — `git commit -m "feat(preview): nine component reference pages with tabs and an on-this-page rail"`.

## Reference page fill procedure (Tasks 12–14)

Each of these tasks adds the missing sections to its pages: one `ComponentSection` per registry section,
showing every variant, size and state the component's recipe defines, as live components. Client islands
hold local state for controlled examples. Overlays and popover pickers are closed on load, with a preset
value.

- [ ] **Step 1: Extend `apps/preview/e2e/components.spec.ts`** for the task's pages: inside `main`'s sections there is one `h2` per registry section, and the rail lists the same names in order; plus what the task's section adds.
- [ ] **Step 2: Run** `pnpm build && pnpm --filter @kemo/preview exec playwright test e2e/components.spec.ts` — Expected: FAIL for the task's pages.
- [ ] **Step 3: Implement** the sections.
- [ ] **Step 4: Run** the check chain, `pnpm build && pnpm test:e2e` — Expected: PASS.
- [ ] **Step 5: Commit** with the task's message.

### Task 12: Reference pages — Buttons and Forms

- **Pages:** `/components/buttons`, `/components/forms`.
- **Notes:** fill the variant gaps the spec lists (Button `2xs`/`xl`/`2xl`, Input variants and sizes, Checkbox sizes and variants). New sections: ToggleGroup, SegmentGroup, InputAddon, Textarea, NumberInput, PinInput, Editable, TagsInput, RadioGroup, RadioCardGroup, Switch, FileUpload (accepts a file and lists it).
- **Commit:** `feat(preview): the buttons and forms reference pages show every component`

### Task 13: Reference pages — Pickers, Overlays and Navigation

- **Pages:** `/components/pickers`, `/components/overlays`, `/components/navigation`.
- **Notes:** the date picker holds `2026-12-05`, with a range example whose presets are explicit ranges. The Toast section has one button per type (info, success, warning, error, loading) through `notify` / `notifyTask`; loading resolves after two seconds. Dialog and Drawer sizes; Menu; Tooltip; HoverCard; Popover. Tabs, Breadcrumb, Pagination.
- **E2E adds:** a toast fires from the Toast section and can be closed.
- **Commit:** `feat(preview): the pickers, overlays and navigation reference pages`

### Task 14: Reference pages — Data, Surfaces, Typography and Layout

- **Pages:** `/components/data-display`, `/components/surfaces`, `/components/typography`, `/components/layout`.
- **Notes:** Badge sizes, Alert variants and statuses, Card variants, Skeleton variants (with `SkeletonCircle` and `SkeletonText`), Link variants. New sections: Table, Avatar, Progress, Code, Kbd, DisplayValue, Clipboard, Carousel, Image, Accordion, Collapsible, ScrollArea, Splitter, AbsoluteCenter, Group, Span.
- **E2E adds:** the dark-theme check for all nine pages; the old smoke test "component pages show every Park component" is removed.
- **Commit:** `feat(preview): the data, surfaces, typography and layout reference pages`

### Task 15: Settings shell, Profile and Appearance

**Files:**

- Create: `apps/preview/src/lib/mock-settings.ts`, `apps/preview/src/lib/settings-reducer.ts`, `apps/preview/src/lib/settings-reducer.test.ts`, `apps/preview/src/components/settings/{settings-shell.tsx,settings-demo.tsx,profile-tab.tsx,appearance-tab.tsx}`, `apps/preview/src/app/settings/layout.tsx`, `apps/preview/src/app/settings/[[...tab]]/page.tsx`
- Modify: `apps/preview/src/lib/mock-dashboard.ts` (Settings `href: '/settings'`), `apps/preview/src/lib/panel-sections.ts` ("Settings" after "Access"), `apps/preview/test/kemo-ui.ts` if the reducer test needs a library helper

**Interfaces:**

- Produces:
  - `settingsTabs = [{ id: 'profile', label: 'Profile' }, { id: 'appearance', … }, { id: 'security', … }, { id: 'notifications', … }, { id: 'data', … }] as const`; `tabHref(id)`: `/settings` for `profile`, `/settings/<id>` otherwise.
  - `SETTINGS_TODAY = '2026-12-05'`.
  - `SettingsState` with `saved` and `draft` copies of `profile { displayName, website, avatar?: { name: string; url: string } }` and `appearance { theme: 'light' | 'dark' | 'system'; accent: string /* hex */; layout: 'comfortable' | 'compact' | 'wide'; textSize: number }`, plus `security`, `notifications`, `data` (filled by Task 16).
  - `settingsReducer(state, action)` with at least `profile/edit`, `profile/save`, `profile/reset`, `appearance/edit`, `appearance/save`, `appearance/reset`; `validateProfile(profile): { displayName?: string; website?: string }` (display name required; website must parse as a host name).
  - `SettingsShell({ children })`: the reducer in context, inside `ConsoleFrame active="settings"`; `useSettings()` throws outside it. `SettingsDemo({ tab })` renders `PageHeader` ("Settings", "Your profile, how the console looks, and how it reaches you"), `RouteTabs` over `settingsTabs`, and the tab's component.
  - The route follows `apps/preview/src/app/access/[[...tab]]/page.tsx`: `generateStaticParams`, `notFound()` for an unknown or nested tab, `metadata.title = 'Settings · <label>'`.
- Behaviour, per the spec's "Behaviour" section: saving waits 300 ms, shows the button's loading state, then `notify` success; a display name or website containing "fail" rejects with an inline error and an error toast; Reset restores `saved`; the drop zone accepts one PNG or JPEG up to 2 MB and previews it with `Image`; Display name is an `Editable`; User ID has a `Clipboard` copy; Website has an `InputAddon`. Appearance: `ToggleGroup`, `ColorPicker` (swatches and a hex field, values through `parseColor`), `RadioCardGroup`, `Slider` (12–18), and a preview strip that reflects all four (forced light or dark, the accent on its button, the text size, the layout's row padding and width).

- [ ] **Step 1: Write the failing reducer tests**: edit then save copies draft to saved; reset restores; `validateProfile` on an empty name and on `not a host`; a save with errors does not change `saved`.
- [ ] **Step 2: Run** `pnpm --filter @kemo/preview test` — Expected: FAIL.
- [ ] **Step 3: Implement** the reducer, shell, route and the two tabs (the other three tabs render an `EmptyState` for now).
- [ ] **Step 4: Run** the check chain, `pnpm build && pnpm test:e2e` — Expected: PASS (the smoke route loop is not edited; Settings gets its own spec in Task 17).
- [ ] **Step 5: Commit** — `git commit -m "feat(preview): the Settings demo's shell, Profile and Appearance tabs"`.

### Task 16: Settings Security, Notifications and Data

**Files:**

- Create: `apps/preview/src/components/settings/{security-tab.tsx,notifications-tab.tsx,data-tab.tsx}`
- Modify: `apps/preview/src/lib/{mock-settings.ts,settings-reducer.ts,settings-reducer.test.ts}`, `apps/preview/src/components/settings/settings-demo.tsx`

**Interfaces:**

- Consumes: Task 15's shell, reducer and `notify` / `notifyTask`.
- Produces reducer actions `security/verify(code)`, `security/turnOff`, `security/signOut(sessionId)`, `notifications/set(patch)`, `data/setRange(range)`, `data/rate(stars)`; state `security { twoStep: boolean; sessions: { id; device; browser; place; signedInAt /* ISO UTC */; current: boolean }[] }`, `notifications { channels: ('email' | 'slack' | 'sms')[]; timeZone: string; pauseUntil: string /* ISO date */; events: Record<string, boolean> }`, `data { range: { from: string; to: string } | null; stars: number }`.
- Behaviour, per the spec: "Turn on" is `aria-disabled` until six digits; a code ending in `0` is rejected; success swaps the card to "Two-step verification is on" with Turn off. Sessions: a `HoverCard` on the device name, Sign out behind a `Popover` confirmation, focus returns to the sessions list, the current device has no Sign out. Notifications: `ToggleGroup` (multiple), `Combobox` of time zones, `DatePicker` with `min` = `SETTINGS_TODAY` and a preset value after it, an `Accordion` of three groups (first open) of `Switch`es; each change saves at once with a toast naming it. Data: a range `DatePicker` with explicit presets computed from `SETTINGS_TODAY` ("Last 7 days" is today minus six days to today; "Last 30 days" likewise), a `Collapsible` "Advanced options", Export `aria-disabled` without a range and resolving through `notifyTask` to "Export ready"; a `RatingGroup` and Send (needs one star); Delete workspace opens `ConfirmDialog` and confirming shows "Nothing was deleted. This is a demo."

- [ ] **Step 1: Write the failing reducer tests**: a code ending in `0` leaves `twoStep` false and returns an error; another six-digit code turns it on; sign-out removes that session and never the current one; a `pauseUntil` before `SETTINGS_TODAY` is refused; `data/setRange` with a preset gives the expected ISO dates.
- [ ] **Step 2: Run** `pnpm --filter @kemo/preview test` — Expected: FAIL.
- [ ] **Step 3: Implement** the three tabs.
- [ ] **Step 4: Run** the check chain, `pnpm build && pnpm test:e2e` — Expected: PASS.
- [ ] **Step 5: Commit** — `git commit -m "feat(preview): the Settings demo's Security, Notifications and Data tabs"`.

### Task 17: Settings e2e

**Files:**

- Create: `apps/preview/e2e/settings.spec.ts`

- [ ] **Step 1: Write the tests** the spec lists under "E2E → `settings.spec.ts`", with `guardErrors`: the five tabs are links with their own URLs and one `h1` each; a draft display name survives a tab change and is gone after reload; save Profile shows "Profile saved" and the toast can be closed; "fail" shows the inline error; Reset; a 3 MB PNG buffer is rejected with the message and a small PNG is accepted and previewed (`setInputFiles`); Copy shows "Copied"; five digits leave Turn on `aria-disabled`, `123450` is rejected, `123456` turns it on; Sign out through the popover removes the row and focus is inside the sessions list; a switch change shows its toast; the Pause-until picker does not offer 4 December 2026; "Last 7 days" fills 29 Nov 2026 – 5 Dec 2026; the Delete dialog's Cancel and confirm paths and focus back on the trigger; `/settings/nope` is a 404; no sideways scroll at 375px on each tab; dark theme.
- [ ] **Step 2: Run** `pnpm build && pnpm --filter @kemo/preview exec playwright test e2e/settings.spec.ts` — Expected: PASS; any failure is a defect in Tasks 15–16 to fix here, with the fix in this commit.
- [ ] **Step 3: Run** the check chain and the full `pnpm test:e2e`.
- [ ] **Step 4: Commit** — `git commit -m "test(preview): the Settings demo end to end"`.

### Task 18: Gallery, docs and final verification

**Files:**

- Create: `docs/settings-demo.md`
- Modify: `apps/preview/gallery/manifest.ts`, `docs/gallery/**`, `docs/park-ui.md`, `docs/known-issues.md`, `docs/shared-pieces.md` (the two re-exported helpers), `docs/development.md`, `README.md`

- [ ] **Step 1: Manifest.** The `components` family: nine shots built from `componentGroups` (the ids `buttons`, `forms`, `surfaces`, `typography` stay). A new `settings` family, guide `../settings-demo.md`, five shots: `profile` (setup: save, so the toast is in frame), `appearance`, `security`, `notifications` (first accordion group open), `data`.
- [ ] **Step 2: Docs.** `docs/settings-demo.md` in the style of the other guides: what the demo is, the five tabs, the failure paths ("fail", a code ending in `0`, a file over 2 MB), what it is not, a Screenshots line. `docs/park-ui.md`: every new transform. `docs/known-issues.md`: a section "Park components (2026-12-05)" with a row for each leftover (toasts over the panel trigger; the popover `RootProvider` slip; the slider's orientation if not forwarded; Ark's real-clock "today"; Ark parts Park does not wrap). README: the Documentation table and the roadmap item.
- [ ] **Step 3: Capture** `make gallery` for every family (sandbox disabled).
- [ ] **Step 4: Visual check.** Every PNG of the auth, dashboard, status, access, deployments, blog and forum families is byte-identical to the baseline (`cmp -s`) and is restored with `git checkout --`; a real difference is a regression: stop and report it with the pixel count. Look at each of the 28 new or changed PNGs (nine component pages and five Settings tabs, light and dark) and describe them in the report.
- [ ] **Step 5: Final verification** — `make check` exits 0; `pnpm build && pnpm test:e2e` passes; `node scripts/park-ui/sync.mjs port` leaves the tree unchanged; `git status --porcelain` is empty after the commit.
- [ ] **Step 6: Commit** — `git commit -m "docs: the Settings demo guide, the new port transforms and the component and Settings screenshots"`.
