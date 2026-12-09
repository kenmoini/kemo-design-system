# Careers Pages Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the Careers family (an openings page with filters, a page per role and an apply form with a CV upload), lift Contact's private send, failure alert and confirmation into shared form pieces, add the system's first file field, and make every `/careers` link in the preview real.

**Architecture:** Shared pieces come first, each in its own task: `useFormSend`, `FormFailure` and `FormConfirmation` are lifted out of `pages/contact/contact-form.tsx` and Contact is re-pointed at them with no observable change; `FileField` wraps Park's `FileUpload` as a form field; `SearchField` and `SelectField` gain opt-in props for the filter row. `packages/ui/src/pages/careers` then holds `CareersPage` (About's marketing sections plus the filtered, grouped list inside `SiteLayout` `header="overlay"`), `CareersApplyForm` (react-hook-form with zod over the shared pieces) and `CareersJobPage` (`header="sticky"`, `Prose`, a sticky summary card, the form). The preview supplies mock roles, a mock handler with the "fail" convention, two routes, filters kept in the query, and the chrome changes.

**Tech Stack:** React 19, Next.js 16 App Router (standalone and static-export builds), Panda CSS 2.5, Ark UI 5.40 / Park UI components, react-hook-form 7.91 with zod 4, `lucide-react`, Vitest + Testing Library (jsdom), Playwright.

**Spec:** `docs/superpowers/specs/2026-12-08-careers-pages-design.md` (its "Decisions" and "Our calls" are binding). The look is `docs/superpowers/specs/assets/2026-12-08-careers-playback.html`. It builds on `docs/superpowers/specs/2026-12-04-example-families-roadmap.md` (the four "Changes made during the … build" sections override the earlier text; the last two hold the lessons), `docs/contact-page.md`, `docs/about-page.md`, `docs/shared-pieces.md`, `docs/park-ui.md` ("Composing the components") and `docs/known-issues.md`.

## Global Constraints

- **Synced files are never hand-edited:** `packages/ui/src/components/ui/**` (except `password-input.tsx`), `src/theme/recipes/**`, `src/theme/colors/**`, `global-css.ts`, `conditions.ts`, `text-styles.ts`. No task here needs a port transform; if one seems needed, stop and report.
- No new npm dependencies in the library or the preview.
- Inside `packages/ui/src/**`: relative styled-system imports, Park components from `components/ui`, tokens only, static style props (a variant is a `cva` or a conditional between literal values; a style prop fed by a variable is not extracted), longhand spacing props (never a two-value string such as `gap="4 3"`), hide-only range rules for responsive show and hide, `'use client'` on every file with client-only hooks or event handlers. Shared modules (`components/**`, `layouts/**`, `lib/**`) never import `pages/**`.
- A component that forwards a recipe variant to a Park component passes literal values, or is tracked through `track()` in `packages/ui/panda.config.ts` with a row in `packages/ui/src/panda-manifest.test.ts`.
- Park's unstyled slots are composed `asChild`; style Park slot components with `css()` classes (utilities beat recipes). A submit button uses Park's `loading` state (the one standing exception to "aria-disabled for a control that turns itself off"), and focus is sent somewhere deliberate whenever the focused control is removed.
- Small text is at least 4.5:1 against its background: `fg.muted` for secondary text, never `fg.subtle` at `sm` or `xs`; error text is the `error` token.
- New public names: value names into `PUBLIC` in `packages/ui/src/public-exports.test.ts`, type names into `packages/ui/src/public-types.test.ts`, in sorted position; never remove one. Names outside the shared folders carry the family's name (`CareersApplyForm`, `filterCareersJobs`, `CAREERS_NOTE_MAX`).
- The preview imports the library only from the `@kemo/ui` root and its own modules through `@/`. It depends only on `@kemo/ui`, `lucide-react`, `next`, `next-themes` and React.
- Exactly one `h1` per page. A section whose content is absent is not rendered. Nothing is shown by colour alone. Library pages never fire toasts, never call a network and never read the wall clock.
- The house form pattern: `useForm` with `zodResolver`, `mode: 'onSubmit'`, `reValidateMode: 'onChange'`, `noValidate` on the form, fields from `components/forms`.
- The preview has two builds. Links go through `linkComponent`; the current path is compared through `useCurrentPath`; a query parameter is read with `useSearchParams` inside `Suspense`; every dynamic segment is listed by `generateStaticParams`.
- **Layout rules that jsdom cannot see** (sticky position, grid placement, alignment, equal heights) are pinned by geometry assertions in the e2e suite, not by generated class names.
- **Test first.** Where a task has a "write the failing test" step, write it, run it and keep the failing output for the report before implementing. Reviewers judge each test by whether it would fail if its requirement broke.
- **Docs are written from the source**, statement by statement; a reviewer checks each sentence against the code.
- **Check chain before every commit:** `pnpm --filter @kemo/ui lib && pnpm test && pnpm typecheck && pnpm lint && pnpm format:check`.
- **E2E:** tasks that touch `apps/preview`, a layout or a page run `pnpm build && pnpm test:e2e` (built preview on :3100, sandbox disabled). The owner's dev server on :3000 is never stopped. E2E, gallery and `make pages-e2e` never run at the same time; `make pages-e2e` leaves the export build in `.next` (run `pnpm build` before the next e2e, gallery or typecheck run). A subagent never hands back while a suite it started is still running.
- **Visual baseline:** before Task 1 the controller captures the gallery of every existing family from the pre-phase commit into the plan's workspace. "Unchanged" below means byte-identical to that baseline, never to the committed PNGs (known issue T10). Four shots (`auth/login`, `auth/forgot-password`, `auth/complete-profile`, `settings/profile`) can differ by a few invisible pixels between runs: re-capture once before reading a difference there as a change.
- Stage by explicit path only; one commit per task on `main` unless the task says otherwise; no push. Starting counts: 1,332 library tests, 115 preview, 48 script, 383 e2e, 21 pages-e2e.

## Review Focus

1. **Contact after the lift.** Nothing observable changes: its unit and e2e assertions are not edited, and its gallery shots are byte-identical to the baseline. Pinned in Task 2.
2. **A file offered while one is chosen, by a path a visitor can take** (the "Replace" control, not a test pushing into the hidden input): a good file replaces, a bad one is refused with the sentence and the chosen file stays. Pinned in Tasks 3 and 9.
3. **A file dropped where there is no zone** (on a chosen file's row, or beside the field): the browser never opens it and nothing typed is lost. Pinned in Tasks 3 and 9.
4. **A failed send keeps the file itself**, and the next send submits that same `File`. A second send while one is pending does nothing. Pinned in Tasks 1, 6 and 9.
5. **Typing in the search box while the address is rewritten:** no remount, no lost characters, focus stays; an address with unknown values loads as "all". Pinned in Tasks 5, 8 and 9.
6. **The pinned bar.** The summary card never slides under it; Full name, the failure alert and the confirmation's heading land below it when focus moves to them, at 375 px too. Pinned in Task 9.
7. **The static export:** every role's page is prerendered, the filters are read from the query, rewriting the query keeps the base path and the trailing slash, and Careers is current on a role's page. Pinned in Task 9.
8. **An existing page that looks different.** Only shots whose bar or footer gain the Careers link may change. Pinned by the baseline comparison in Task 10.

---

### Task 1: `useFormSend`, `FormFailure`, `FormConfirmation`

**Files:**

- Create: `packages/ui/src/components/forms/use-form-send.ts`, `form-failure.tsx`, `form-confirmation.tsx`, and a test file beside each
- Modify: `packages/ui/src/components/forms/form-fields.tsx` (`errorMessage` gains an optional fallback), `components/forms/index.ts`, `packages/ui/src/public-exports.test.ts`, `packages/ui/src/public-types.test.ts`, `docs/shared-pieces.md`

**Interfaces:**

- Consumes the code to lift in `packages/ui/src/pages/contact/contact-form.tsx`: `rejectionMessage`, `send` and `submit` with the `mounted` and `busy` refs, `FailureAlert`, `ContactSent`. Read it first; this task copies behaviour and look exactly and does not change that file.
- Produces `useFormSend<V>({ handleSubmit, onSubmit, onSent?, failed })` returning `{ submit, failure }`: `handleSubmit` is react-hook-form's for the form (its submitted values are `V`); `onSubmit: (values: V) => void | Promise<void>`; `onSent?: (values: V) => void`; `failed: string`; `submit: (event: FormEvent<HTMLFormElement>) => void`; `failure: FormFailureState | null` with `FormFailureState = { message: string; id: number }`. Exports `UseFormSendOptions<V>` and `FormFailureState`.
- Produces `FormFailure({ message })` (`FormFailureProps`): Park `Alert.Root` `status="error"` `variant="surface"`, `role="group"` named by its description, `tabIndex={-1}`, no outline, `scrollMarginTop`, its own alert icon; on mount `scrollIntoView({ block: 'nearest' })` then `focus({ preventScroll: true })`.
- Produces `FormConfirmation({ title, children, summary?, action?, headingLevel? })` (`FormConfirmationProps`): the tick, `title` as a heading (`headingLevel?: 2 | 3 | 4`, default 2) focused on mount with no outline, `children` in a `role="status"` stack, `summary?: { label: string; value: ReactNode }[]` as a `dl` (not rendered when absent or empty), `action?: ReactNode` under it.
- `errorMessage(cause, fallback?)` returns the fallback instead of the generic sentence when given; `useFormSend` uses it.

- [ ] **Step 1: Write the failing tests.** `useFormSend` (through a small test form): a click and an Enter and a scripted submit while one send is pending call `onSubmit` once; a rejection with an `Error`, with a string and with nothing sets `failure.message` to the message, the string and `failed`; two rejections give two ids; a new send clears `failure`; `onSent` is called with the values after a resolution and not after a rejection; a send that settles after unmount logs nothing and calls no `onSent`. `FormFailure`: a `group` whose name is the message; it has focus after mount; mounting a second one with a new key focuses the new node; it renders without `scrollIntoView` defined. `FormConfirmation`: the heading has focus and is an `h2` by default, `h3` and `h4` on request; the status region holds only `children`; the summary's terms and values; no `dl` without a summary; the action renders.
- [ ] **Step 2: Run** `pnpm --filter @kemo/ui test -- use-form-send form-failure form-confirmation` — Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** the check chain — Expected: PASS.
- [ ] **Step 5: Docs:** rows for the three in `docs/shared-pieces.md`, saying when to use `useFormSend` and `FormFailure` (a public form whose top may be off screen; a confirmation follows) and when `useFormSubmit` and `FormAlert` (short forms and dialogs).
- [ ] **Step 6: Commit** — `git commit -m "feat(ui): useFormSend, FormFailure and FormConfirmation, the shared send of a public form"`.

### Task 2: Contact sends through the shared pieces

**Files:**

- Modify: `packages/ui/src/pages/contact/contact-form.tsx`, `docs/contact-page.md`, `docs/known-issues.md` (N6, N7)

**Interfaces:**

- Consumes Task 1's three pieces.
- `ContactForm`'s props, labels, roles, accessible names, focus moves and rendered look do not change. The topic is still normalised before it is sent and before the confirmation is shown.

- [ ] **Step 1: Re-point `ContactForm`:** remove its private `rejectionMessage`, send and submit guards, `FailureAlert` and the body of `ContactSent`, using `useFormSend`, `FormFailure` (keyed by `failure.id`) and `FormConfirmation` (the three sentences as children, the topic and message as the summary, "Send another message" as the action).
- [ ] **Step 2: Run** `pnpm --filter @kemo/ui test -- contact` — Expected: PASS with no assertion in `contact-form.test.tsx`, `contact-page.test.tsx` or `schemas.test.ts` edited. If an assertion must change, stop and report it as a behaviour change.
- [ ] **Step 3: Run** the check chain, then `pnpm build && pnpm test:e2e` — Expected: 383 passed, `e2e/contact.spec.ts` unedited.
- [ ] **Step 4: Visual.** `make gallery ONLY=contact`; every `docs/gallery/contact/*.png` is byte-identical to the controller's baseline (restore the files afterwards with `git checkout --`). A difference is a defect to fix, not to commit.
- [ ] **Step 5: Docs:** `docs/contact-page.md` where it describes the private helper and alert; in `docs/known-issues.md` delete N7 and reword N6 to what remains (`FaqAccordion`'s fixed `h3`).
- [ ] **Step 6: Commit** — `git commit -m "refactor(ui): the contact form sends through the shared pieces"`.

### Task 3: `FileField`

**Files:**

- Create: `packages/ui/src/components/forms/file-field.tsx`, `file-field.test.tsx`
- Modify: `packages/ui/src/components/forms/index.ts`, the two public-surface tests, `docs/shared-pieces.md`, `docs/park-ui.md` (what composing `FileUpload` as a field needed)

**Interfaces:**

- Consumes Park's `FileUpload` (`components/ui/file-upload.tsx`) and `FieldMessages` from `form-fields.tsx`. Read `apps/preview/src/components/settings/profile-tab.tsx` (`PictureField`) for how accepted and rejected files are gathered once per drop, and `@zag-js/file-upload` in `node_modules` for the real rules (`maxFiles`, `accept`, `FILE_EXISTS`, where drops are taken).
- Produces `FileField({ label, value, onChange, accept, maxFileSize, maxFiles?, hint?, error?, required?, labels?, name? })` forwarding a ref to the control that takes focus when the field is in error (the zone; the "Replace" control when a file is chosen). `value: File[]`; `onChange: (files: File[]) => void`; `accept: Record<string, string[]>`; `maxFileSize: number` (bytes); `maxFiles?: number` (default 1); `hint?: ReactNode`; `labels?: Partial<FileFieldLabels>` with `FileFieldLabels = { zone: string; drop: string; browse: string; choose: string; replace: string; remove: (name: string) => string; refused: (names: string[]) => string }`. Exports `FileFieldProps`, `FileFieldLabels` and `fileFieldLabels` (the defaults: "Drop a file here or", "browse", "Choose a file", "Replace", `Remove ${name}`, and `${name} was not added.` or `${n} files were not added.`).
- Behaviour (spec "Behaviour", CV): the zone is a button for the keyboard, named by `labels.zone` (default: the field's label), showing `drop` and `browse` from `md` and `choose` below, with `hint` under them. A chosen file is a row (a tile with the extension, the name, the size, "Replace" at `maxFiles` 1, and a remove control named by `labels.remove`); `hint` stays under the rows. Remove returns focus to the zone when it comes back. A refusal is the field's own state: shown under the field in the error colour and announced, only when a drop or a pick brought no usable file; cleared by the next accepted file or a removal. `error` (the form's) shows in the same place when there is no refusal, and marks the zone invalid. A file dropped anywhere on the field outside a zone is never opened by the browser.

- [ ] **Step 1: Write the failing tests** (files through the hidden input with `userEvent.upload`, `applyAccept: false` where a refusal is the point): the zone is a button named by the label and described by the hint; an accepted file calls `onChange([file])` once and shows its row with name and size; remove calls `onChange([])` and focuses the zone; with a file chosen, a good file through "Replace" calls `onChange` with the new file alone; a file of the wrong kind, one over `maxFileSize`, and two at once at `maxFiles` 1 with neither usable each leave `value` untouched (no `onChange`) and show `labels.refused` with the names, in a live region; a good and a bad file together take the good one and show no refusal; re-picking the chosen file shows no refusal; a file with an empty `type` and an allowed extension is accepted; `maxFiles={3}` shows three rows, no "Replace", and refuses a fourth; `error` is the zone's description and the zone is invalid; `required` shows the asterisk; a `drop` event on the chosen file's row is default-prevented.
- [ ] **Step 2: Run** `pnpm --filter @kemo/ui test -- file-field` — Expected: FAIL.
- [ ] **Step 3: Implement.** If replacing by a drop on the chosen row is not reachable with Park's parts, the drop does nothing (but is still default-prevented): say so in the report; Task 10 records it.
- [ ] **Step 4: Run** the check chain — Expected: PASS.
- [ ] **Step 5: Docs:** the `FileField` row in `docs/shared-pieces.md`; a paragraph in `docs/park-ui.md` beside the existing `FileUpload` notes.
- [ ] **Step 6: Commit** — `git commit -m "feat(ui): FileField, a file upload as a form field"`.

### Task 4: `SearchField` fills a row and clears; `SelectField` can hide its label

**Files:**

- Modify: `packages/ui/src/components/search-field/search-field.tsx` and its test, `packages/ui/src/components/forms/form-fields.tsx` and its test, `docs/shared-pieces.md`, `docs/known-issues.md` (L9)

**Interfaces:**

- `SearchField` gains `size: 'md'` (the input at Park's `md` size, the form as wide as its container, no "Search" button) and `clear?: { label: string; onClear: () => void }`: while the input holds text a clear button named `clear.label` shows inside the field's end; pressing it calls `onClear` and keeps focus in the input; the browser's own clear glyph for `type="search"` is hidden when `clear` is given. `sm` and `lg` render exactly as today.
- `SelectField` (and `MultiSelectField`, through the shared base) gains `hideLabel?: boolean`: the label stays the control's accessible name and is not drawn. Default rendering is unchanged.

- [ ] **Step 1: Write the failing tests:** `md` has no submit button and its form carries the full-width class while `sm` keeps `14rem`; the clear button is absent when empty and present with text; pressing it calls `onClear` once and the input has focus; without `clear` there is no such button at any size; `SelectField hideLabel` is still found by its label's name and the label element is visually hidden; without it the label is drawn as before.
- [ ] **Step 2: Run** `pnpm --filter @kemo/ui test -- search-field form-fields` — Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** the check chain, then `pnpm build && pnpm test:e2e` — Expected: 383 passed (the forum's search unchanged).
- [ ] **Step 5: Docs:** the two rows in `docs/shared-pieces.md`; L9 reworded to what remains (the fixed "Search" label at `lg`).
- [ ] **Step 6: Commit** — `git commit -m "feat(ui): SearchField fills a row and clears; SelectField can hide its label"`.

### Task 5: The careers types, the filter and `CareersPage`

**Files:**

- Create: `packages/ui/src/pages/careers/types.ts`, `content.ts`, `filter.ts`, `careers-page.tsx`, `parts.tsx` (private: the filter row, a team's group, a role's row, the empty box), `test-content.tsx`, `index.ts`, and tests `filter.test.ts`, `careers-page.test.tsx`
- Modify: `packages/ui/src/index.ts`, the two public-surface tests

**Interfaces:**

- Consumes `SiteLayout`, `SiteChrome`, `Hero`, `StatsBand`, `MarketingSection`, `SectionHeading`, `FeatureGrid`, `CtaBand`, `LinkButton`, `SearchField` (`md`, `clear`), `useSearchQuery`, `SelectField` (`hideLabel`), `ListStatus`. Read `packages/ui/src/pages/about/about-page.tsx` for how the hero, the overlapping stats band and the closing band are composed.
- Produces the types of the spec's "Components and API" (`CareersTeam`, `CareersLocation`, `CareersJob`, `CareersFilters`, `CareersContent`, `CareersPageProps`); `filterCareersJobs(jobs, teams, filters): CareersJob[]`; `careersLabels` with `CareersLabels = typeof careersLabels`: `search: 'Search roles'`, `clearSearch: 'Clear search'`, `team: 'Team'`, `allTeams: 'All teams'`, `location: 'Location'`, `allLocations: 'All locations'`, `clear: 'Clear filters'`, `heroAction: (n) => string` ("See 8 open roles", "See 1 open role"), `count: (n) => string` ("8 open roles", "1 open role"), `filteredCount: (shown, total) => string` ("2 of 8 roles", "1 of 8 roles"), `teamCount: (n) => string` ("3 roles", "1 role"), `emptyTitle: 'No open roles match'`, `emptyBody: 'Try another search, or clear the filters to see every open role.'`, `none: 'There are no open roles right now.'`; and `CareersPage({ chrome, content, teams, locations, jobs, jobHref, filters?, defaultFilters?, onFiltersChange?, labels? })`.
- The "Open roles" section has the id `open-roles`, takes focus from the hero's button (a link to `#open-roles`; `tabIndex={-1}`, no outline) and is named by its heading. A role's row is one link (through `chrome.linkComponent`) whose name is the role's title; the line and the pay band are text beside it. A team's name is an `h3`.
- `onFiltersChange` is called with all three values each time a committed value changes (a select at once, the search after `useSearchQuery`'s 300 ms, "Clear filters" once). With `filters` given, the page shows those values and keeps only the typed text locally.

- [ ] **Step 1: Write the failing tests.** `filterCareersJobs`: each filter alone, together, a role listing every location under each, the search against title and team name ignoring case and outer spaces, an unknown team or location id treated as "all", order preserved. `CareersPage`: one `h1`; the sections in order and each omitted when its content is absent; groups in the teams' order with their counts and no group for a team without roles; the hero link's text for 8 and for 1 and its `#open-roles` target; "8 open roles" then "2 of 8 roles" after choosing a team; "Clear filters" appears with a filter, resets all three and focus is in the search box; typing "writer" narrows after the delay (fake timers) and the input keeps focus; the empty result shows the box with the one "Clear filters" and none in the count's row; no roles at all (no hero link, no filter row, `labels.none`); `filters` controlled (the page shows them; a change calls `onFiltersChange` and does not change what is shown until the prop does); `defaultFilters` uncontrolled; the header mode is `overlay`; the hidden status announces the count.
- [ ] **Step 2: Run** `pnpm --filter @kemo/ui test -- careers` — Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** the check chain — Expected: PASS.
- [ ] **Step 5: Commit** — `git commit -m "feat(ui): the careers openings page with its filters"`.

### Task 6: The apply schema and `CareersApplyForm`

**Files:**

- Create: `packages/ui/src/pages/careers/schemas.ts`, `careers-apply-form.tsx`, and tests `schemas.test.ts`, `careers-apply-form.test.tsx`
- Modify: `packages/ui/src/pages/careers/content.ts`, `types.ts`, `index.ts`, `test-content.tsx`, the two public-surface tests

**Interfaces:**

- Consumes `useFormSend`, `FormFailure`, `FormConfirmation`, `FileField`, `TextField`, `TextareaField`, `emailSchema`, `LinkButton`.
- Produces `CAREERS_CV_MAX_BYTES = 5 * 1024 * 1024`, `CAREERS_NOTE_MAX = 2000`, `careersApplySchema`, `CareersApplyValues = { name: string; email: string; location: string; link: string; cv: File; note: string }` (what `onSubmit` receives: trimmed strings, `link` empty or a full `https://` or `http://` address, `cv` the one file), `careersApplyLabels` with `CareersApplyLabels` (field labels "Full name", "Email", "Where are you based?", "Link (optional)", "CV", "Anything else? (optional)"; placeholders "you@example.com", "City, country", "GitHub, LinkedIn or a portfolio", "Why this role, or what we should know"; `cvHint: 'One PDF or Word file, up to 5 MB'`; the zone's words "Drop your CV here or", "browse", "Choose a file", "Replace"; `cvRefused: (names) => string` ("portfolio.zip was not added: use one PDF or Word file up to 5 MB."); `send: 'Send application'`, `sending: 'Sending'`, `failed: 'We could not send your application. Try again.'`, `sentTitle: 'Application sent'`, `thanks: (firstName) => string`, `writeTo: (email) => string`, `summaryRole: 'Role'`, `summaryCv: 'CV'`, `allRoles: 'See all open roles'`, `count: (length, max) => string`), and `CareersApplyForm({ title, description?, role, onSubmit, reply, privacy?, rolesHref, linkComponent?, labels? })` with `CareersApplyFormProps`.
- Validation messages (fixed in the schema): "Enter your name.", "Enter a valid email address.", "Say where you are based.", "Enter a web address, such as https://github.com/you.", "Attach your CV.", "Keep the note under 2,000 characters."
- The form draws `title` as an `h2` and `description` under it and is named by that heading; after a send both are gone and the confirmation's `h2` ("Application sent") has focus. Accepted kinds: `application/pdf` (`.pdf`), `application/msword` (`.doc`), `application/vnd.openxmlformats-officedocument.wordprocessingml.document` (`.docx`). The note's count shows from 1,800 characters as Contact's message does.

- [ ] **Step 1: Write the failing tests.** Schema: each rule and message; outer spaces trimmed; a name of spaces is empty; `github.com/priya` becomes `https://github.com/priya`; `http://` kept; `not a link` and `https://` alone refused; an empty link allowed; no file refused; a note of 2,000 passes and 2,001 fails. Form: nothing is validated before Send; an empty Send shows the four required messages with focus on Full name; with the three text fields filled and no file, focus goes to the zone; each error clears when fixed, the CV's when a file is accepted; the count at 1,799 and 1,800; the pending state (the button waits and a second submit does nothing); a rejection shows `FormFailure` with the message, keeps every value and the file's row, and the next resolved send receives the same `File` object; a rejection without a message shows `labels.failed`; a resolution shows the confirmation with "Thanks, Priya.", `reply`, "We will write to …", the role and the file's name, and a link to `rolesHref`; after it the form's heading and description are gone; `onSubmit` receives trimmed values and the normalised link; the form is found by `getByRole('form', { name: title })`.
- [ ] **Step 2: Run** `pnpm --filter @kemo/ui test -- careers` — Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** the check chain — Expected: PASS.
- [ ] **Step 5: Commit** — `git commit -m "feat(ui): the careers apply form and its schema"`.

### Task 7: `CareersJobPage`

**Files:**

- Create: `packages/ui/src/pages/careers/careers-job-page.tsx`, `careers-job-page.test.tsx`
- Modify: `packages/ui/src/pages/careers/content.ts`, `types.ts`, `parts.tsx`, `index.ts`, `test-content.tsx`, the two public-surface tests

**Interfaces:**

- Consumes `SiteLayout` (`header="sticky"`), `Crumbs`, `Prose`, `LinkButton`, `CareersApplyForm`, Park `Badge` or the existing tag treatment for the three tags, `Card`.
- Produces `CareersJobPage({ chrome, job, team, careersHref, careersLabel?, contact?, apply, onSubmit, labels? })` with `CareersJobPageProps`; `careersLabel` defaults to "Careers"; `labels?: Partial<CareersLabels & CareersApplyLabels>`; `careersLabels` gains `applyAction: 'Apply for this role'`, `summary: 'About this role'`, `factTeam: 'Team'`, `factLocation: 'Location'`, `factType: 'Type'`, `factPay: 'Pay band'`, `factPosted: 'Posted'`, `questions: 'Questions?'`.
- Structure: crumbs (Careers linking to `careersHref`, then the title as the current page); the team's label as the eyebrow, the title as the `h1`, tags for `job.location`, `job.type` and `job.pay` when present; from `lg` a grid of the text column (`Prose` with `job.body`, then the apply card with the id `apply`) and the summary card (`aside` named `labels.summary`) which is sticky below the bar; below `lg` the DOM order puts the summary card first. The summary card holds the button (a link to `#apply`), a `dl` of the facts that exist, and the contact line when given. Pressing the button moves focus to Full name while the form shows and to the confirmation's heading after a send, and scrolls the target into view below the bar.

- [ ] **Step 1: Write the failing tests:** one `h1` (the title); crumbs with the link and the current page; the eyebrow; the tags and no tag for an absent `pay`; the `Prose` headings as `h2`s; the `aside` by name with each fact, and no "Posted" or contact line when absent; the header mode is `sticky`; the summary button's `href` is `#apply` and pressing it focuses Full name; after a resolved send pressing it focuses the "Application sent" heading; the summary precedes the text in DOM order; the form receives `apply.title`, `apply.description`, `apply.reply`, `apply.privacy` and `careersHref`.
- [ ] **Step 2: Run** `pnpm --filter @kemo/ui test -- careers` — Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** the check chain — Expected: PASS.
- [ ] **Step 5: Commit** — `git commit -m "feat(ui): the careers job page"`.

### Task 8: The preview routes, the mock roles and handler, and the chrome

**Files:**

- Create: `apps/preview/src/lib/mock-careers.tsx`, `mock-careers.test.ts`, `apps/preview/src/components/careers/careers-demo.tsx`, `apps/preview/src/app/careers/page.tsx`, `apps/preview/src/app/careers/[job]/page.tsx`
- Modify: `apps/preview/src/lib/site-chrome.tsx`, `apps/preview/src/lib/panel-sections.ts`, `apps/preview/src/components/about/about-demo.tsx` (its comment), `apps/preview/e2e/about.spec.ts`, `apps/preview/e2e/contact.spec.ts` and `apps/preview/e2e-pages/pages.spec.ts` (only the expectations the chrome change makes false), `docs/known-issues.md` (M1 removed), `docs/about-page.md`, `docs/contact-page.md`, `docs/development.md` (statements that `/careers` does not exist)

**Interfaces:**

- Consumes `CareersPage`, `CareersJobPage` and their types.
- Produces `careersContent`, `careersTeams` (Engineering, Design, Community, Customers, Product, Operations), `careersLocations` (`europe`, `africa`, `asia-pacific`), `careersJobs` (the playback's eight roles, titles, lines and pay bands word for word; slugs from the titles, the first `senior-platform-engineer`; a role "Remote, anywhere" lists all three location ids), `careersApply` (`title: 'Apply for this role'`, `description` and `reply` both "We reply to every application within five working days.", `privacy: 'We use what you send only to consider you for this role.'`), `careersContact` (`careers@kemo.example`), `careersDelayMs = 600`, `mockApplySubmit(values: { name: string })` (waits 600 ms; rejects with "We could not send your application. Nothing was lost: try again, or write to careers@kemo.example." when the name contains "fail" in any case; never reads the file), `CareersListDemo` and `CareersJobDemo({ slug })`.
- Routes: `/careers` (metadata title "Careers"); `/careers/[job]` with `generateStaticParams` over `careersJobs`, `dynamicParams = false`, `notFound()` for an unknown slug and the role's title in the metadata.
- Filters in the address: `?q=`, `?team=`, `?location=` read with `useSearchParams` inside `Suspense` (the fallback is the page with no filters) and passed as `defaultFilters` when the page first has them; `onFiltersChange` rewrites the query by replacing the history entry with a query-only relative URL (so the base path and trailing slash of the export are kept), and removes the parameters that are "all". The page is not keyed on the query and must not remount as it changes. Check the bundled Next docs (`apps/preview/node_modules/next/dist/docs/`) for the supported way to replace the entry without a navigation.
- Chrome: nav About, Blog, Community, Contact, Careers (`/careers`); footer Company group About, Blog, Careers; the `unbuilt` set and the `SiteLink` wrapper deleted (Next's `Link` directly). The closing band's action is "Write to us" to `/contact/side-by-side?topic=other`. Panel entries "Careers: open roles" (`/careers`) and "Careers: a role" (`/careers/senior-platform-engineer`) after the Contact entries.

- [ ] **Step 1: Write the failing handler test** (`mock-careers.test.ts`, fake timers): pending at 599 ms and resolved at 600 ms; "fail" in the name in any case rejects at 600 ms with exactly the sentence; every role's slug is unique and every `team` and `locations` id names an entry.
- [ ] **Step 2: Implement** the mocks, the demos, the routes and the chrome changes. Every role's text has the five headings; the Senior Platform Engineer's is the playback's word for word; "How we hire" and "What you get" are shared; write the other seven roles' first three sections in the same voice and length.
- [ ] **Step 3: Update** the existing e2e expectations the chrome change makes false (nav and footer link lists, anything asserting `/careers` is a 404 or is not prefetched). Do not loosen any other assertion. New Careers tests belong to Task 9.
- [ ] **Step 4: Look at it.** `pnpm build`, serve it, and capture `/careers` and `/careers/senior-platform-engineer` at 1440, 768 and 375 in both themes, plus: a team chosen, a search, the empty result, the errors, a chosen file, a refused file, sending, failed and sent. Compare each with the playback frame by frame and list every difference with its cause in the report. Check on screen what jsdom cannot show: the three filter controls share one height; the summary card sticks below the bar; the stats band overlaps the hero; the clear bar turns solid after the hero; typing in the search box rewrites the address without losing focus or characters; no console error on either route, with a query too. A difference that is a library defect is fixed test-first in the library and committed first as `fix(ui): <what it fixes>`.
- [ ] **Step 5: Docs:** M1 deleted; the stale `/careers` statements in the three guides corrected from the source.
- [ ] **Step 6: Run** the check chain, `pnpm build && pnpm test:e2e` (383, with the updated expectations), `make pages-e2e` (21), then `pnpm build`.
- [ ] **Step 7: Commit** — `git commit -m "feat(preview): the Careers routes, the mock roles and handler, and Careers in the site chrome"`.

### Task 9: End-to-end tests

**Files:**

- Create: `apps/preview/e2e/careers.spec.ts`
- Modify: `apps/preview/e2e-pages/pages.spec.ts`, `apps/preview/e2e/about.spec.ts` (one test)

- [ ] **Step 1: Write `careers.spec.ts`** with the helpers in `e2e/helpers.ts`, files given to the page as in-memory payloads (name, media type, buffer):
  - each route answers 200 with one `h1` and no console error; `/careers/nope` is a 404; no horizontal scroll at 375 and 768 on both;
  - openings: the hero's link moves focus to the roles section and the next Tab is in the search box; the clear bar is solid after scrolling past the hero; the three filter controls have one height and at 375 the search box sits above the two selects (geometry);
  - typing "writer" key by key leaves exactly that text in the box with focus kept, shows "1 of 8 roles" and puts `q=writer` in the address without adding a history entry; each select narrows and writes its parameter; "Clear filters" resets all three, empties the query and focuses the search box; `?team=engineering&location=europe` loads applied ("2 of 8 roles"); `?team=nope` loads as all; the empty result shows the one "Clear filters"; a row leads to its role's page;
  - a role: the summary card keeps its top below the bar's bottom after scrolling the text, and at 375 comes before the text (geometry); its button puts focus in Full name, wholly below the bar, at 1440 and 375;
  - the form: an empty Send shows the four messages with focus on Full name; a PDF through the picker shows its row; with it chosen, a 5 MB + 1 byte PDF and a `.zip` through "Replace" are each refused with the sentence, announced, and the chosen row stays; remove brings the zone back focused; a file dropped on the chosen row does not navigate away and the typed text is still there; a send with "fail" in the name shows the sending state, then the alert focused and wholly in view below the bar at 1440 and 375, with every field and the file's row intact, and a corrected name then sends; a good send shows "Application sent" focused and below the bar, the three sentences, the role and the file's name, and "See all open roles" leads back; a double click sends once (count the mock's 600 ms timers, as `contact.spec.ts` does);
  - the dark theme (a card's background differs from the light theme's); the Site nav marks Careers current on both routes.
- [ ] **Step 2:** in `about.spec.ts`, "See open roles" now navigates to the Careers page (its `h1` is visible). In `pages.spec.ts`: `${BASE}/careers/?team=engineering` is applied; choosing a location there keeps the base path and the trailing slash in the address; `${BASE}/careers/senior-platform-engineer/` loads with Careers current in the Site nav; the nav's Careers link works by a click.
- [ ] **Step 3: Mutation-check** each flow test by breaking what it names (a temporary local edit, reverted), and list the checks in the report. Run `pnpm build`, the new spec with `--repeat-each=5`, `pnpm test:e2e`, `make pages-e2e`, then `pnpm build` — Expected: PASS. A test that fails because the page is wrong is fixed in the page (its own commit first, `fix(...)`), not in the test.
- [ ] **Step 4: Commit** — `git commit -m "test(preview): the Careers pages end to end, on both builds"`.

### Task 10: Gallery, docs and final verification

**Files:**

- Modify: `apps/preview/gallery/manifest.ts`, `docs/gallery/README.md` (generated), `docs/shared-pieces.md`, `docs/development.md`, `docs/known-issues.md`, `README.md`, `docs/superpowers/specs/2026-12-04-example-families-roadmap.md` (the Order table's and the brief table's Careers rows only)
- Create: `docs/careers-pages.md`, PNGs under `docs/gallery/careers/`; changed PNGs under `docs/gallery/about/` and `docs/gallery/contact/`

- [ ] **Step 1: Gallery.** Family `careers` after `contact`, guide `../careers-pages.md`: `openings` and `job` (both themes); `openings-phone` and `job-phone` (375 by 812, light); viewport-only light shots `filtered` (Engineering chosen, scrolled to the roles), `empty`, `apply-errors`, `apply-file` (a PDF chosen), `apply-refused` and `apply-sent`. Capture with `make gallery ONLY=careers`, open every PNG (crop the tall ones) and compare with the playback.
- [ ] **Step 2: Baseline comparison.** `make gallery`, then compare every re-captured PNG outside `docs/gallery/careers/` with the controller's baseline. Files identical to the baseline are restored with `git checkout --`. The About and Contact shots whose bar or footer show the Careers link are expected to differ: open each, confirm nothing else changed, and commit them. Any other difference is reported with the file and the reason, and not committed.
- [ ] **Step 3: Write `docs/careers-pages.md`** in the shape of `docs/contact-page.md`: the exports; `CareersPage` and its content, the filters (controlled and uncontrolled, what `onFiltersChange` reports and when), the empty states; `CareersJobPage`; `CareersApplyForm` state by state, the CV's rules, `labels`, what a host's `onSubmit` receives and must do (the traps from Contact's guide, and that the `File` is the host's to upload); the preview routes, the query parameters and the "fail" convention; limits; a "Screenshots:" line. Read the source for every statement.
- [ ] **Step 4: Update** `docs/shared-pieces.md` (confirm the rows from Tasks 1, 3 and 4), `docs/development.md` (what `careers.spec.ts` and the Pages checks cover), `README.md` (the page sets, the guides table, the roadmap item's "done so far"), the roadmap's two Careers rows (one layout at `/careers` and `/careers/[job]`), and `docs/known-issues.md`: a `## Careers pages (2026-12-08)` section with what this build left (at least: whether a drop on a chosen file's row replaces it; anything Task 8's comparison left unmatched; N12 still open and now covering both forms).
- [ ] **Step 5: Final verification**: the check chain; `pnpm build && pnpm test:e2e`; `make pages-e2e`; `pnpm build`; `node scripts/park-ui/sync.mjs port` leaves the tree unchanged; `git status --short` is empty after the commit.
- [ ] **Step 6: Commit** — `git commit -m "docs: the Careers pages guide and screenshots; About's and Contact's shots with Careers in the chrome"`.
