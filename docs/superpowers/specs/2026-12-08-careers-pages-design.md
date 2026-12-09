# Careers pages: open roles, a job page and an apply form

Date: 2026-12-08. Status: all three mockup screens approved in the visual brainstorm. Everything under "Our
calls" was decided by the author of this document, not by the owner.

Builds on: `docs/superpowers/specs/2026-12-04-example-families-roadmap.md` (Phase 3, and its four "Changes
made during the … build" sections, which override the earlier text), `docs/about-page.md`,
`docs/contact-page.md`, `docs/shared-pieces.md`, `docs/park-ui.md` ("Composing the components") and
`docs/known-issues.md` (rows N3 to N7, N12, M1, K22 and L9 are in this phase's path).

Mockups (fragments for the brainstorm frame; they render standalone in a browser):

- `docs/superpowers/specs/assets/2026-12-08-careers-layouts.html` (three layouts for the openings page; B,
  "Culture first", chosen, with A's filter row in place of its chips)
- `docs/superpowers/specs/assets/2026-12-08-careers-job-apply.html` (three places for the apply form; A, "At
  the foot of the job page", chosen)
- `docs/superpowers/specs/assets/2026-12-08-careers-playback.html` (approved as shown; **this is the
  reference for the look** of both pages at desktop and phone width, the filter states, the apply form's six
  states and the dark theme; it ends with a list of notes)

## Intent

About's and the phone menu's "See open roles" lead to a 404. This phase builds what they point at: a page
that sells the company and lists its open roles, a page per role, and an apply form with a CV upload. It is
the design system's second public form, so the pieces Contact kept private (a send that can fail, a focused
failure alert, a confirmation) become shared here, and the system gains its first file field.

| Part       | What it is                                                                                                 |
| ---------- | ---------------------------------------------------------------------------------------------------------- |
| Openings   | `CareersPage`: hero, stats, "how we work", roles grouped by team under a search box and two selects        |
| A role     | `CareersJobPage`: the role's text, a summary card that stays in view, the apply form under the text        |
| The form   | `CareersApplyForm`: name, email, where you are based, a link, a CV, a note; errors, sending, failure, sent |
| New shared | `FileField`, `FormFailure`, `FormConfirmation`, `useFormSend` (all in `components/forms`)                  |
| Preview    | `/careers`, `/careers/[job]`, the chrome's Careers links made real, e2e on both builds, gallery            |

## Goals, non-goals, anti-goals

**Goals**

- Both pages as the playback draws them, at 1440, 768 and 375 px, in the light and dark host themes.
- Filtering that is quick, shareable and never a dead end: the list narrows as you type or choose, the
  address follows, and an empty result offers the way back.
- Every state of the apply form can be seen without a network: field errors, a chosen file, a refused file,
  sending, a failed send that keeps everything (the file included), and the confirmation.
- Keyboard and screen-reader use works throughout: the three filters are named, the count is announced, the
  file field is operable and its refusals are announced, errors are tied to their fields, and focus goes
  where the visitor needs it after each step.
- Contact's form uses the shared pieces and behaves and looks exactly as it does today.
- Every link to `/careers` in the preview (About's hero and closing band, the phone menu) reaches a real
  page.

**Non-goals**

- Layouts A and C of the openings page; the apply form in a tab or a drawer.
- Uploading: the host's `onSubmit` receives the `File`. No progress bar, virus scan, resume parsing,
  captcha or rate limit.
- Closed or expired roles, saved drafts, sign-in, an application status page, scheduling.
- A pager, sorting, or a "type" filter. Several files in one application (the field's API allows it; the
  form asks for one).
- Localisation.

**Anti-goals** (the phase has failed if any of these is true, even with every test green)

- A failed send loses the chosen file or anything typed.
- A refused file disappears without a reason, or replaces a good file already chosen.
- A filter leaves the visitor on an empty list with no way back.
- Typing in the search box loses focus or characters.
- Contact's form looks or behaves differently after the lift.

## Constraints

- The roadmap's rules and the lessons of Phases 0.1 to 2 bind (see the roadmap's four "Changes made"
  sections): no hand edits to synced files; tokens only; static style props and literal recipe variants;
  longhand spacing props; hide-only range rules; shared modules never import `pages/**`; the root barrel
  names its `lib/` exports; the two public-surface guard tests are extended, never trimmed; public names are
  family-prefixed unless they are shared pieces; Park's unstyled slots are composed `asChild`; small text is
  at least 4.5:1 against its background. A control that turns itself off while focused uses `aria-disabled`,
  with the standing exception of a submit button in Park's `loading` state.
- Layout rules that jsdom cannot see (sticky position, grid placement, alignment) are pinned by geometry
  assertions in the e2e suite, not by generated class names.
- No new npm dependencies.
- Library pages never fire toasts, never call a network and never read the wall clock. A role's "posted"
  date is a string the host supplies.
- The preview has two builds. In the static export no route may need a server: every role's page is listed
  by `generateStaticParams`, and the filters are read from the query in a client component under `Suspense`.
- One commit per task on `main`; e2e, gallery and `make pages-e2e` never run at the same time; the owner's
  dev server on 3000 is left alone.
- "No visual change" for every existing page is proved against a same-day capture of the commit before the
  phase, never against the committed PNGs (known issue T10). Expected changes: the shots whose top bar or
  footer gain the Careers link (About, Contact).

**What exists today** (read before planning)

- `packages/ui/src/pages/contact/contact-form.tsx` holds, privately, what this phase lifts: `rejectionMessage`,
  the `send` function with its `mounted` and `busy` guards and a numbered `failure`, `FailureAlert` (Park's
  `Alert`, `variant="surface"`, `role="group"` named by its message, focused and scrolled into view on
  mount), and `ContactSent` (a tick, a focused `h2`, a `role="status"` block of sentences, a summary list,
  an action). `MessageField` shows a count from 1,800 characters.
- `packages/ui/src/components/forms/`: `TextField`, `TextareaField`, `SelectField` (its `label` is always
  drawn), `RadioCardField`, `useFormSubmit` (no sent state, no unmount guard, a generic fallback sentence)
  and, outside the barrel, `FormAlert` (`role="alert"`), `FieldMessages` and `errorMessage`. There is no
  file field.
- Park's `FileUpload` is synced (`components/ui/file-upload.tsx`: `Root`, `Dropzone`, `Trigger`,
  `HiddenInput`, `Label`, `ItemGroup`, `Item`, `ItemName`, `ItemSizeText`, `ItemDeleteTrigger`, `Context`,
  `List`). Its recipe has one size and no disabled rule (K22). The Settings demo's picture field
  (`apps/preview/src/components/settings/profile-tab.tsx`) shows how accepted and rejected files are
  gathered once per drop and how the zone's accessible name is set through `translations`.
- `SearchField` (`components/search-field`) has two sizes that fix its width (14rem, or full with a "Search"
  button) (L9). `useSearchQuery` (`lib/use-search-query.ts`) keeps the typed text locally and commits it
  after 300 ms, controlled or not. `ListStatus` is a hidden `role="status"` count. `Crumbs`, `Prose`
  (typed blocks: paragraph, heading, list and others) and `LinkButton` are shared.
- Phase 1's marketing sections (`Hero` with `tone="night"` and `overlap`, `StatsBand` with `overlap`,
  `MarketingSection`, `SectionHeading`, `FeatureGrid`, `CtaBand`) and `SiteLayout`'s `header="overlay"`
  (clear over a night hero, solid after it) and `header="sticky"`. A pinned bar pads the document
  (`scroll-padding-top`) so hash targets and focused fields land below it.
- The preview's `apps/preview/src/lib/site-chrome.tsx` keeps a set of unbuilt routes with one entry,
  `/careers`, and a `SiteLink` wrapper that skips prefetch for it (M1). About's demo passes
  `careersHref="/careers"`.
- `/contact` redirects to `/contact/side-by-side` and drops any query; the Contact mock's fourth topic has
  the id `other`.

## Approaches

The owner chose the layout and where the form lives. What was left is how the shared pieces are cut.

1. **Lift Contact's three behaviours as three small pieces, and build the apply form from them (chosen).** A
   hook for the send (`useFormSend`), the focused alert (`FormFailure`) and the confirmation
   (`FormConfirmation`), each usable alone. Contact is re-pointed at them in its own task, with its tests
   unchanged, before the apply form is written.
2. **One `PublicForm` wrapper** that owns the form element, the alert, the button row and the confirmation.
   Contact's topic control, its reply sentence beside the button and its live region do not fit a fixed
   frame; the wrapper would grow a prop for each.
3. **Copy Contact's private code into the apply form.** The roadmap and known issue N7 rule this out: a
   third copy would follow at Pricing.

For the file field: a form field over Park's `FileUpload` that holds `File[]` and takes `maxFiles`
(chosen), so the Support tickets and Chat phases can ask for several; a single-`File` field would be re-cut
then.

## The look

The playback is the reference. It is drawn at about 0.6 scale: read order, alignment and proportions from it
and use the nearest theme text style. Sections sit in the marketing container.

**The openings page.** The About page's manner: the clear bar over a Nightfall hero (eyebrow "Careers", the
`h1`, a lede and a light button "See 8 open roles"), a four-figure stats band overlapping the hero's foot,
"How we work" with three points, then "Open roles": a row of three controls (a search box, a team select, a
location select; the search box the widest), a count under them, and the roles grouped under their team's
name with its number of roles. A role is a row: the title, a line with its location and type, the pay band
at the end and an arrow; the whole row leads to the role. A gradient band closes the page ("Don't see your
role?" with a light button), above the chrome's dark footer. Below `md` the stats go two across, the points
one across, the search box takes a row of its own above the two selects, and a role's pay band moves under
its line.

**Filter states.** With any filter set, the count reads "2 of 8 roles" and teams without a match are not drawn. While at least one role matches, "Clear filters" sits at the end of the count's row. When nothing matches, the count's row has no such control: a dashed box says so and offers the one "Clear filters". The search box shows a clear control while it holds text.

**The job page.** The plain solid bar, pinned. Crumbs ("Careers / Senior Platform Engineer"), the team as
an eyebrow, the title as the `h1`, and three tags (location, type, pay band). From `lg`, two columns: the
role's text with the apply card under it, and a narrow summary card that stays in view while the text
scrolls (a solid "Apply for this role" button with a down arrow, then team, location, type, pay band and
posted date, then a "Questions?" line with an address). Below `lg` the summary card comes first, its facts two across, then the text, then the apply card. Every fact the host gives is drawn at every width (the playback's phone frame leaves out the posted date and the "Questions?" line only to fit the drawing).

**The apply card.** "Apply for this role" and a line under it, then: Full name and Email side by side;
"Where are you based?" and Link side by side; the CV field (a dashed drop zone: "Drop your CV here or
browse" over "One PDF or Word file, up to 5 MB"); "Anything else?"; and a last row with a privacy line at
the start and "Send application" at the end. Below `md` the fields stack, the drop zone reads "Choose a
file", and the privacy line sits over a full-width button.

**The form's states** (the playback's fourth row):

1. **Errors.** A field in error has a red border (the drop zone a red dashed one) and a line under it.
2. **A CV chosen.** The drop zone is replaced by a row with a file tile, the name, the size, a "Replace" control and a remove control; the rule stays as a hint under it. (The playback draws no "Replace" and says "Choosing another replaces this one" without a way to choose; see "Our calls".)
3. **A file refused.** The drop zone stays, in the error colour, with a line saying which file was not
   added and what is allowed.
4. **Sending.** The button shows a spinner and "Sending".
5. **Failed.** A red alert at the top of the form; everything is still there, the file included.
6. **Sent.** The card's contents, its heading and line included, are replaced by the confirmation: a tick, "Application sent", three short
   sentences, a summary (role, CV file name) and "See all open roles".

Required fields carry the house asterisk and "(optional)" is part of the optional labels' text, as on
Contact (the playback omits the asterisks). Where a shared section's phone layout differs from the
playback's drawing (the "how we work" points draw their icon above the title), the shared section is used
as it is.

Text sizes, as nearest styles: the openings page's hero as About's; "How we work" and "Open roles" as
About's section headings; a team's name `md` semibold; a role's title `md` medium, its line and pay `sm`;
the job page's `h1` `3xl` rising to `4xl` at `md`; the role's text as `Prose` draws it; the apply card's
heading `xl`; hints, tags and errors `sm`. No text below 4.5:1.

## Behaviour

**Openings**

- **The list.** The host passes teams, locations and roles. Roles are drawn under their team, teams in the
  host's order, roles in the host's order within a team. A team with no roles is not drawn.
- **Search.** Matches a role's title or its team's name, ignoring case and surrounding spaces, as you type
  (after 300 ms without a key). The clear control empties it and keeps focus in the box.
- **Selects.** "All teams" and "All locations" are the first options and the defaults. A role lists the
  locations it is open to; one that is open anywhere lists them all.
- **Count.** "8 open roles" with nothing set; "2 of 8 roles" otherwise ("1 open role", "1 of 8 roles"). The
  count is announced to assistive technology when it changes, once.
- **Clearing.** "Clear filters" appears when any of the three is set (in the count's row while something matches, in the dashed box when nothing does; never both), resets all three and moves focus to the search box (the control that was pressed is gone).
- **Nothing matches.** The groups are replaced by the dashed box. With no roles at all (the host passes
  none) the hero's button, the filter row and the count are not drawn, and the section says there are no
  open roles right now; the closing band still offers to write in.
- **The address.** The page reports its filters through a callback and takes starting values, so a host can
  keep them in the address. In the preview they are `?q=`, `?team=` and `?location=`; a change replaces the
  current history entry (filtering does not fill the back button); a value that names no team or location
  is ignored.
- **The hero's button** names the number of roles ("See 8 open roles", "See 1 open role") and jumps to the
  "Open roles" section, which takes focus so the next Tab lands in the search box.

**A role**

- **The summary card's button** moves focus into the apply card: to Full name while the form shows, to the confirmation's heading after a send (the confirmation's heading is the card's `h2` then, since the form's own heading has gone). The card scrolls into view below the bar.
- **The summary card** stays in view from `lg` and never slides under the pinned bar. Facts the host leaves
  out (posted date, the questions address) are not drawn.
- **Crumbs** lead back to the openings page.

**The apply form**

- **Fields.** Full name (required), Email (required, `emailSchema`), "Where are you based?" (required),
  Link (optional), CV (required, one file), "Anything else?" (optional, at most 2,000 characters, with the
  count from 1,800 that Contact's message has). Leading and trailing spaces do not count.
- **Link.** Optional. A value without a scheme has `https://` put in front before it is checked and sent
  (`github.com/priya` becomes `https://github.com/priya`); what is not then a web address is an error.
- **CV.** One file, of the kinds `.pdf`, `.doc` and `.docx`, up to 5 MB, by dropping it on the zone or
  through the file picker (the zone is a button for the keyboard). A file is accepted when its media type
  or its extension is one of those allowed, which is the rule Park's `FileUpload` applies. A chosen file is
  shown by name and size with two controls: "Replace" opens the picker, and the file picked there takes the
  chosen one's place; remove brings the zone back with focus on it. When a drop or a pick brings no usable
  file (the wrong kind, too large, or several at once of which none can be taken), the field is left as it
  was and says why under it: "portfolio.zip was not added: use one PDF or Word file up to 5 MB." The
  refusal is announced, and it clears when a file is accepted or removed. When a drop brings a usable file
  among others, that file is taken and nothing is said about the rest, as the Settings picture field does;
  picking the file that is already chosen changes nothing and says nothing. A file dropped on the field
  while one is chosen never makes the browser open it (the page and everything typed would be lost).
- **Errors.** Nothing is validated until Send. Then every field in error shows its message ("Enter your
  name.", "Enter a valid email address.", "Say where you are based.", "Enter a web address, such as
  https://github.com/you.", "Attach your CV.", "Keep the note under 2,000 characters."), focus moves to the
  first one (the drop zone when it is the CV), and each field re-validates as it changes.
- **Sending, failure, sent.** As on Contact. Send calls the host's `onSubmit(values)`; while it is pending
  the button waits and a second send does nothing. A rejection shows its message (or a default sentence) in
  an alert at the top of the form, scrolled into view and focused, and nothing is lost, the file included.
  A resolution replaces the form with the confirmation and focuses its heading: "Thanks, Priya." (the first
  word of the name), the reply line, "We will write to priya@northwind.example.", a summary of the role and
  the file's name, and a link back to the openings page. There is no "send another".
- **A send that settles after the form has gone** touches nothing.

**Contact after the lift.** Nothing a visitor or a test can observe changes: the same roles and names, the
same focus moves, the same words, the same pixels.

## Components and API

Names are fixed; a prop not listed is the builder's to add if a part needs it. All are exported from the
`@kemo/ui` root with their prop types.

**`components/forms` (new, shared)**

- `useFormSend<V>({ handleSubmit, onSubmit, onSent?, failed })` returns `{ submit, failure }`.
  `handleSubmit` is react-hook-form's; `onSubmit: (values: V) => void | Promise<void>` is the host's;
  `onSent?: (values: V) => void` runs after it resolves; `failed: string` is the sentence for a rejection
  with no message of its own. `submit` goes on the form's `onSubmit` and ignores a second submit while one
  runs (validation included). `failure` is `{ message: string; id: number } | null`, cleared when a send
  starts and given a new `id` for each rejection. Nothing is set after the component unmounts.
- `FormFailure({ message })`: Contact's failure alert, unchanged in look and contract (a focusable
  `role="group"` named by its message; on mount it is scrolled into view and focused; not a
  `role="alert"`). A form renders it keyed by `failure.id`. `FormAlert` stays as it is for the short forms
  that use it; the guide says which is for what.
- `FormConfirmation({ title, children, summary?, action?, headingLevel? })`: the tick, the title as a
  heading that takes focus on mount (`headingLevel?: 2 | 3 | 4`, default 2), `children` (the sentences) as
  the `role="status"` block, `summary?: { label: string; value: ReactNode }[]` as a description list (not
  drawn when empty), and `action?: ReactNode` under it. Closes the heading half of N6.
- `FileField({ label, value, onChange, accept, maxFileSize, maxFiles?, hint?, error?, required?, labels?,
name? })` with `value: File[]`, `onChange: (files: File[]) => void`, `accept: Record<string, string[]>`
  (a media type to its extensions, as Park's `FileUpload` takes it), `maxFileSize` in bytes, `maxFiles`
  default 1, `hint?: ReactNode` (the rule, drawn in the zone and under a chosen file). `labels` overrides
  the zone's words (`drop`, `browse`, `choose`, `replace`, `remove: (name) => string`,
  `refused: (names: string[]) => string`, and `zone`, the zone's accessible name). It forwards a ref to the
  control that should take focus when the field is in error. With `maxFiles` 1 the chosen file's row has a "Replace" control (`labels.replace`) and a picked file takes its place; with more, files are added up to the limit and each has its own row. Refusals are reported
  through `labels.refused` and are the field's own state; `error` is the form's.

**`components/search-field` and `components/forms` (changed, by opt-in props only)**

- `SearchField` can fill its container at the selects' height without the "Search" button, and can show a
  clear control. `SelectField` can keep its label for assistive technology without drawing it. The forum's
  and every other existing use renders as before. Closes the width half of L9.

**`pages/careers` (new)**

- Types: `CareersTeam = { id: string; label: string }`; `CareersLocation = { id: string; label: string }`;
  `CareersJob = { slug: string; title: string; team: string; location: string; locations: string[]; type:
string; pay?: string; posted?: string; body: ProseBlock[] }` (`team` is a team's id, `location` the words
  shown, `locations` the ids it matches); `CareersFilters = { q: string; team: string; location: string }`
  (an empty string is "all").
- `filterCareersJobs(jobs, teams, filters): CareersJob[]` and `careersLabels` (fixed strings, with small functions
  where a value is inserted: the hero button, the two counts, a team's count), overridable through `labels`.
- `CareersPage({ chrome, content, teams, locations, jobs, jobHref, filters?, defaultFilters?,
onFiltersChange?, labels? })` with `jobHref: (job: CareersJob) => string`, `chrome: SiteChrome`, and
  `content: CareersContent`: `hero: { eyebrow?: string; title: string; lede?: string }` (required), `stats?:
{ label: string; items: { value: string; label: string }[] }`, `values?: { title: string; description?:
string; items: FeatureGrid's items }`, `roles: { title: string }`, `closing?: { title: string;
description?: string; action: { label: string; href: string } }`. `filters` makes the page controlled;
  without it the page keeps its own state from `defaultFilters`. `onFiltersChange` is called with the
  committed filters (the search after its 300 ms). The page sets `header="overlay"` itself.
- `CareersJobPage({ chrome, job, team, careersHref, careersLabel?, contact?, apply, onSubmit, labels? })`
  with `team: CareersTeam`, `contact?: { label: string; href: string }` (the "Questions?" line),
  `apply: { title: string; description?: string; reply: string; privacy?: ReactNode }` (`reply` is the
  confirmation's second sentence) and `onSubmit: (values: CareersApplyValues) => void | Promise<void>`. The
  page sets `header="sticky"` itself.
- `CareersApplyForm({ title, description?, role, onSubmit, reply, privacy?, rolesHref, labels? })` with `title` and `description` (the card's heading and the line under it, drawn by the form while it shows and gone once the confirmation replaces it; the heading names the form) and `role: string` (the role's title, for the summary). `careersApplySchema` (zod) and
  `CareersApplyValues = { name: string; email: string; location: string; link: string; cv: File; note:
string }`. `CAREERS_CV_MAX_BYTES` (5 MB) and `CAREERS_NOTE_MAX` (2,000). The form's `labels` cover its
  field labels, placeholders, the zone's words and refusal sentence, the button, the default failure
  sentence and the confirmation's words; the six validation messages belong to the schema.

**`pages/contact` (changed)**

- `ContactForm` uses `useFormSend`, `FormFailure` and `FormConfirmation`. Its props, labels, markup roles
  and names are unchanged.

## Preview

- `/careers` renders `CareersPage`; `/careers/[job]` renders `CareersJobPage` for a known slug and 404s
  otherwise, with `generateStaticParams` over the mock roles and a title per role.
- Mock content in `apps/preview/src/lib/mock-careers.tsx`: the playback's copy for the openings page word
  for word; six teams (Engineering, Design, Community, Customers, Product, Operations), three locations
  (Europe, Africa, Asia-Pacific) and the eight roles with the playback's titles, lines and pay bands. Every
  role's text has the playback's five headings ("The role", "What you will do", "What we look for", "How we
  hire", "What you get"); the Senior Platform Engineer's is the playback's word for word; "How we hire" and
  "What you get" are the same in every role; the builder writes the other seven roles' first three sections
  in the same voice and length. Posted dates are fixed strings.
- The mock handler waits 600 ms and follows the "fail" convention: a name containing "fail" rejects with "We
  could not send your application. Nothing was lost: try again, or write to careers@kemo.example." It never
  reads the file.
- The filters are read with `useSearchParams` inside `Suspense` and written back by replacing the history
  entry. Typing in the search box must not remount the page.
- "Don't see your role?" leads to `/contact/side-by-side?topic=other`.
- The site chrome gains Careers: the nav (About, Blog, Community, Contact, Careers) and the footer's Company
  group (About, Blog, Careers). The unbuilt set and the `SiteLink` wrapper go, with known issue M1.
- The preview panel gains two entries; gallery family `careers` (guide `docs/careers-pages.md`): the
  openings page at 1440 in both themes and at 375; a filtered list and the empty result (viewport only);
  the job page at 1440 in both themes and at 375; the apply form's errors, a chosen file, a refused file
  and the sent state (viewport only, light).
- Guide `docs/careers-pages.md` in the shape of `docs/contact-page.md`; `docs/shared-pieces.md` gains the
  four shared pieces and the two changed ones; README rows; the roadmap's two Careers rows; and the stale
  statements in `docs/about-page.md`, `docs/contact-page.md` and `docs/development.md` about `/careers` not
  existing.

## Tests

- **Unit (library).** `useFormSend`: one send for two submits; `failure` set with the rejection's message
  or `failed`, a new id each time, cleared on the next send; `onSent` after a resolution; nothing after an
  unmount. `FormFailure`: the group named by its message, focused on mount. `FormConfirmation`: the heading
  focused and at each level, the status block, the summary and its absence, the action. `FileField`: the
  labelled zone; a file accepted through the input shows its row and calls `onChange`; remove; replace at
  `maxFiles` 1; each refusal (kind, size, count) leaves the value and shows the sentence; a file with an
  empty type and a good extension is accepted; several rows at `maxFiles` 3; the error tied to the zone.
  `filterCareersJobs` and the counts: each filter alone and together, "anywhere", case and spaces, unknown ids.
  `careersApplySchema`: each rule and message, trimming, the scheme added to a link, the limit.
  `CareersPage`: one `h1`; sections in order; omitted sections; groups and their order; the filtered
  count; the empty result and "Clear filters" with focus on the search box; no roles at all; controlled and
  uncontrolled filters. `CareersJobPage`: one `h1`, crumbs, the summary's facts and their absence, the
  header mode. `CareersApplyForm`: nothing validates before Send; each error and focus on the first, the zone
  included; the pending state; a rejection keeps every value and the file; the confirmation's words,
  summary and link. Contact's existing unit tests pass without edits to their assertions.
- **Static extraction and public surface.** A manifest row for any wrapper that forwards a recipe variant;
  the new value and type names in the two guard tests.
- **E2E (`apps/preview/e2e/careers.spec.ts`).** Each route answers 200 with one `h1` and no console error;
  an unknown role is a 404; no horizontal scroll at 375 and 768. Openings: the hero's button lands on the
  roles with the next Tab in the search box; typing narrows the list without losing focus or characters;
  each select; the count; the address follows and a loaded address is applied; an unknown value is
  ignored; the empty result and the way back; a row leads to its role; the clear bar turns solid after the
  hero. A role: the summary card stays in view and below the bar while the text scrolls (geometry), and
  comes first at 375; its button puts focus in Full name below the bar. The form: errors on an empty Send
  with focus on Full name; a file chosen through the picker shows its row; a file that is too large and one
  of the wrong kind are refused with the sentence and the chosen file stays; remove; a "fail" send shows the
  alert in view and focused, at 375 too, and keeps the text and the file; a good send shows the confirmation
  focused and below the bar; a double click sends once; the dark theme. About's "See open roles" reaches
  the page. Contact's spec passes unchanged.
- **Pages export.** `/careers/?team=engineering` is applied; a role's page loads; the Site nav marks
  Careers current on a role's page; the nav's Careers link works by a click.
- **Visual.** A same-day baseline of every existing family: byte-identical, Contact's shots included,
  except those whose bar or footer gain Careers (looked at and re-committed).

## Decisions (owner)

1. **One layout for the openings page: B, "Culture first", with A's row of inputs** (a search box and two
   selects) in place of B's location chips (2026-12-08, first screen).
2. **The apply form sits at the foot of the job page** (second screen, option A).
3. **The playback is approved as shown,** with its notes: the two addresses, filters in the address, no
   pager, the form's fields, one PDF or Word file up to 5 MB, "Don't see your role?" leading to Contact,
   and what is not included.

## Our calls

1. Routes are `/careers` and `/careers/[job]` with no variant segment, as About's; the roadmap's
   `/careers/[variant]` rows are updated.
2. The search matches the title and the team's name, not the role's text: with eight roles, matching the
   text would match almost every search.
3. Filtering replaces the history entry instead of adding one.
4. The count says "2 of 8 roles" when filtered and "8 open roles" when not; a team's heading keeps its own
   count of what is shown.
5. "Clear filters" moves focus to the search box; so does the empty result's button.
6. With no roles at all the section says so and drops the hero's button and the filter row; the playback
   does not draw this.
7. A role that is open anywhere lists every location id; there is no separate "anywhere" flag.
8. The summary card's button focuses Full name, or the confirmation's heading after a send, rather than
   only scrolling.
9. The link field adds `https://` to a value without a scheme instead of refusing it.
10. The CV's kind is judged as Park's `FileUpload` judges it: the media type or the extension may match. A PDF the browser reports under a generic type is accepted by its extension.
11. A refused file never replaces a chosen one, and the refusal sentence names the file. A refusal is shown only when a drop or a pick brought no usable file; re-picking the chosen file is not a refusal.
12. There is no "send another" on the confirmation: one application per role per visit is the expected use;
    reloading the page brings the form back.
13. The note has Contact's count from 1,800 characters, for consistency between the two public forms.
14. The shared pieces are `useFormSend`, `FormFailure` and `FormConfirmation`; `useFormSubmit` and
    `FormAlert` stay for the console's dialogs and the short forms, and the guide says which to use.
15. `FileField` holds `File[]` with `maxFiles`, so later families can ask for several files; this phase
    tests several rows in the unit suite only.
16. The lift happens before the apply form is built and is its own task, proved by Contact's unchanged
    tests and byte-identical shots.
17. Known issue N12 (a real screen-reader pass on the focused-group alert) cannot be closed by this build, and the roadmap's Phase 2 notes ask for that pass before another form copies the alert. This phase does not copy it: it moves the one implementation to a shared place, so a problem found by that pass is fixed once for both forms. `FormFailure` keeps the contract Contact shipped, and the row stays open for the owner.
18. "Don't see your role?" links to `/contact/side-by-side?topic=other`, because `/contact` drops the query
    when it redirects.
19. The shared marketing sections are used unchanged; where their phone layout differs from the playback's
    drawing, they win.
20. The seven roles' texts the playback does not write are the builder's, within the stated shape.
21. The guide is `docs/careers-pages.md` (plural: the family has two pages).
22. A chosen CV's row has a "Replace" control beside the remove control. The approved playback says
    "Choosing another replaces this one" but draws nothing to choose with once the zone has gone; the
    control is the smallest way to make that sentence true.
23. After a send the apply card holds only the confirmation, as the playback's sixth state draws it:
    `CareersApplyForm` draws the card's heading and line itself so they go with the form. (Contact's
    self-service layout keeps its form heading above the confirmation; that page's playback drew it so.)
24. The empty result has one "Clear filters" (in the dashed box), not a second in the count's row.
25. Every fact in the summary card is drawn on phones too.
26. `CareersApplyForm` and `filterCareersJobs` carry the family's name, as every public name outside the
    shared folders does.

## Left to the builder

- The file split inside `pages/careers`, and whether the role row, the team group and the summary card are
  small private components.
- The opt-in prop names on `SearchField` and `SelectField`, and how the three filter controls reach one
  height.
- How the page and the preview keep the filters and the address in step without remounting (the page's
  `filters` / `defaultFilters` / `onFiltersChange` props are fixed; the wiring is not).
- How `FileField` gathers accepted and rejected files from Park's `FileUpload`, how a refusal is announced, and which element takes the forwarded ref. Whether a file dropped on a chosen file's row replaces it or is ignored (it must never navigate the page away; if it is ignored, the guide and a known-issues row say so).
- How the summary card's button finds what to focus inside the apply card.
- Whether Contact's message count and the apply note's share a small helper.
- How the summary card's sticky offset is taken from the bar's height.
- Icons from `lucide-react`; exact spacing; the wording of anything the playback does not show.
