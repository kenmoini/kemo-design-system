# Careers pages

A company Careers family, presentational like the others: what the pages say comes in as data, and
the host supplies the site chrome (`SiteChrome`, which carries `linkComponent`), where a role's row
leads (`jobHref`) and the apply form's `onSubmit`. There are two pages and one form. `CareersPage`
is the openings page: a night hero under the overlay bar, the stats, how we work, and the open roles
grouped by team under a search box and two selects. `CareersJobPage` is a role's page under the
pinned bar: the role's text, a summary card that stays in view, and the apply card under the text.
`CareersApplyForm` is the apply form, with a CV upload, also exported for a page of your own. The
library sends nothing and uploads nothing: the form validates, hands the values (the CV as the
browser's `File`) to `onSubmit`, and shows a failure or a confirmation from what `onSubmit` does.

Screenshots: [gallery](gallery/README.md#careers-pages).

Exports from `@kenmoini/ui`: `CareersPage`, `CareersJobPage`, `CareersApplyForm`, `filterCareersJobs`,
`careersLabels`, `careersApplyLabels`, `careersApplySchema`, `CAREERS_CV_MAX_BYTES` (5 MB, that is
5 × 1024 × 1024 bytes) and `CAREERS_NOTE_MAX` (2000), and the types `CareersPageProps`,
`CareersJobPageProps`, `CareersApplyFormProps`, `CareersContent`, `CareersTeam`, `CareersLocation`,
`CareersJob`, `CareersFilters`, `CareersLabels`, `CareersApplyLabels`, `CareersApplyInput` and
`CareersApplyValues`. The family brought four shared pieces, `FileField`, `useFormSend`,
`FormFailure` and `FormConfirmation` (the last three lifted from Contact's form, which now uses
them), and two opt-in props on shared fields, `SearchField`'s `size="md"` with `clear` and
`SelectField`'s `hideLabel` (which the openings page no longer uses: its selects show their
labels); see [Shared pieces](shared-pieces.md).

All three components are client components: `careers-page.tsx`, `careers-job-page.tsx` and
`careers-apply-form.tsx` start with `'use client'`.

## The openings page

```tsx
<CareersPage
  chrome={chrome} // SiteChrome, spread onto SiteLayout
  content={content} // CareersContent
  teams={teams} // CareersTeam[]: the groups, in this order
  locations={locations} // CareersLocation[]: the location select's options
  jobs={jobs} // CareersJob[]
  jobHref={(job) => `/careers/${job.slug}`}
  filters={filters} // optional; makes the filters controlled
  onFiltersChange={setFilters} // optional; (filters: CareersFilters) => void
  labels={{ search: 'Search jobs' }} // any of careersLabels, each on its own
/>
```

| Prop              | Type                      | Meaning                                                                                                                                                |
| ----------------- | ------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `chrome`          | `SiteChrome`              | The site's top bar and footer. The page spreads it onto `SiteLayout` and sets `header="overlay"` after it, so the bar is clear over the hero           |
| `content`         | `CareersContent`          | Everything the page says apart from the roles (below)                                                                                                  |
| `teams`           | `CareersTeam[]`           | The groups the roles are drawn under, in this order, and the team select's options                                                                     |
| `locations`       | `CareersLocation[]`       | The location select's options                                                                                                                          |
| `jobs`            | `CareersJob[]`            | The roles, in the order each group lists them                                                                                                          |
| `jobHref`         | `(job) => string`         | Where a role's row leads; the row's link goes through the chrome's `linkComponent`                                                                     |
| `filters`         | `CareersFilters`          | Makes the filters controlled (see "The filters")                                                                                                       |
| `defaultFilters`  | `Partial<CareersFilters>` | Without `filters`, the page's own filters start from these; a key left out is "all". Read when the page mounts, not after                              |
| `onFiltersChange` | function                  | Called with all three filters each time a committed value changes (see "The filters")                                                                  |
| `labels`          | `Partial<CareersLabels>`  | Overrides any of the page's words in `careersLabels` (below), each on its own. The words of the content come from `content`, and the roles from `jobs` |

The page, top to bottom:

| #   | Section      | `content` key | What it renders                                                                                                                                                                                                                                                                                    | Rendered when                                   |
| --- | ------------ | ------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------- |
| 1   | Hero         | `hero`        | A night `Hero` aligned to the start: the eyebrow, the `h1` and the lede, then a solid `lg` button, "See 8 open roles" (`labels.heroAction`), a link to `#open-roles`. With stats it leaves room at its foot for the band                                                                           | Always; the button when there is a role to show |
| 2   | Stats        | `stats`       | A `StatsBand` pulled up over the hero's foot, named by `stats.label` (visually hidden): four across from `md`, two below                                                                                                                                                                           | `stats.items` has one                           |
| 3   | How we work  | `values`      | A `SectionHeading` (`values.title` as an `h2`, `values.description` under it) and a `FeatureGrid` of `values.items`: three across from `lg`, two from `md`, one below                                                                                                                              | `values.items` has one                          |
| 4   | Open roles   | `roles`       | `roles.title` as an `h2`, then the filter row (the count above its search box) and the roles grouped by team (or the empty result). The section is a region named by its heading, with the id `open-roles`, focusable from script (the hero's link lands there, so the next Tab is the search box) | Always                                          |
| 5   | Closing band | `closing`     | A night `CtaBand`: `closing.title` as an `h2`, `closing.description` and a solid `md` button with `closing.action`                                                                                                                                                                                 | `closing` is given                              |

An action's href in the closing band is a plain anchor when it starts with `mailto:`, `tel:`,
`http:` or `https:`, and goes through the chrome's `linkComponent` otherwise.

### Open roles

- **The filter row.** A search box and two selects, one height, each under a label line. From
  `md` they share a row, the search box the widest (`1.3fr 1fr 1fr`); below `md` the search box and
  its line have a row of their own above the two selects side by side. The search box is
  `SearchField` at `size="md"`: a `role="search"` form and a `type="search"` input, both named by
  `labels.search` ("Search roles", also the placeholder), with a magnifier at the start and, while
  it holds text, a clear button (`labels.clearSearch`, "Clear search") that empties it, keeps focus
  in it and commits at once. The selects are `SelectField`s with their labels drawn above them, as
  a `SelectField` draws them by default: "Team" and "Location" (`labels.team`, `labels.location`),
  which also name them for assistive technology. Each lists "All teams" or "All locations" first,
  then `teams` or `locations` in order. The three label lines are one line in one look, the select
  label's (`sm`, medium weight, `fg.default`), each 6px above its control, and the three controls
  share one top. The groups, or the empty result, start 32px under the controls.
- **The count.** The label line above the search box: "8 open roles" (`labels.count`) with nothing
  set, "2 of 8 roles" (`labels.filteredCount`) when any filter is set. It is drawn as the selects'
  labels are, but it is plain text and names nothing: the search box keeps `labels.search` as its
  name. A copy of it sits in a visually hidden `role="status"` region that is always there, so each
  new sentence is announced. The total counts the roles whose team names one of `teams`.
- **"Clear filters"** (`labels.clear`), a button drawn as a text link, sits at the end of the
  count's line, its end the search box's end, while a filter is set and at least one role matches.
  It empties the search box, resets both selects, reports the reset once and moves focus to the
  search box. When a commit removes a focused "Clear filters" (the search emptied, or the line's
  button swapped for the empty result's), focus goes to the search box rather than to the page.
- **The groups.** A group per team that has a role to show, in the order of `teams`: the team's
  name as an `h3` with its count ("3 roles", `labels.teamCount`) beside it in muted text, then a
  list of rows in the order of `jobs`. A team with nothing to show is not drawn.
- **A role's row.** The title is the link (to `jobHref(job)`), and its target covers the whole row,
  so the row is one link named by the title alone. Under the title, "Remote, Europe · Full-time"
  (`location` and `type`). The pay band sits at the row's end from `md` and under the line below it;
  an arrow, hidden from assistive technology, ends the row.
- **The empty result.** When filters are set and nothing matches, the groups are replaced by a
  dashed box (its dashes the inputs' border colour): "No open roles match" (`labels.emptyTitle`),
  "Try another search, or clear the filters to see every open role." (`labels.emptyBody`) and an
  outline "Clear filters", which does what the count line's does. The count stays on its line,
  without a "Clear filters" of its own.
- **No roles at all.** When no role's team names one of `teams` (or `jobs` is empty), the hero has
  no button and the section holds its heading and "There are no open roles right now."
  (`labels.none`): no filter row, so no count and no select labels. The closing band is drawn as
  usual.

### The content

The content model (`packages/ui/src/pages/careers/types.ts`); `hero` and `roles` are required:

```ts
interface CareersContent {
  hero: { eyebrow?: string; title: string; lede?: string } // title is the page's one h1
  stats?: { label: string; items: StatsBandItem[] } // { value, label }
  // FeatureGridItem is { icon?, title, description }
  values?: { title: string; description?: string; items: FeatureGridItem[] }
  roles: { title: string } // the roles section's h2
  closing?: { title: string; description?: string; action: { label: string; href: string } }
}
interface CareersTeam {
  id: string
  label: string
}
interface CareersLocation {
  id: string
  label: string
}
interface CareersJob {
  slug: string // the host builds the role's href from it, through jobHref
  title: string
  team: string // a team's id; a role whose team names none of teams is not listed
  location: string // the words shown ("Remote, Europe")
  locations: string[] // the location ids it matches; a role open anywhere lists them all
  type: string // "Full-time", "Contract"
  pay?: string // the pay band, as shown ("€95k to €120k")
  posted?: string // as shown; the host's string, never computed from the clock
  body: ProseBlock[] // the role's text, drawn on its own page with Prose
}
interface CareersFilters {
  q: string // the committed search
  team: string // a team's id
  location: string // a location's id
} // an empty string is "all"
```

What is left out when content is absent: a section whose key is absent, or whose list is empty, is
not rendered, heading included. The hero and the roles section always render. A role whose `team`
names none of `teams` is neither drawn nor counted. A role without `pay` has no pay band.

### The filters

`filterCareersJobs(jobs, teams, filters, locations?)` (`filter.ts`) is the page's rule, exported for
a host that filters elsewhere (on a server, say). It returns the roles the filters let through, in
the order given:

- A role is listed only when its `team` names one of `teams`.
- The search matches a role's title or its team's label, ignoring case and outer spaces.
- The team filter matches the role's `team`; the location filter matches one of its `locations`.
- An empty value is "all", and so is a team id that names none of `teams`. A location id that
  names none of `locations` is "all" too when `locations` is passed; without the fourth argument the
  location id is matched as given, so an unknown one matches nothing. The page passes `locations`.

`"*"` is the selects' own value for "All teams" and "All locations", so no team or location id may
be `"*"`.

**Uncontrolled** (no `filters`): the page keeps its own filters, starting from `defaultFilters`,
which is read when the page mounts and not again.

**Controlled** (`filters` given): the selects and the committed search show `filters`, with an id
that names nothing read as "all"; a change only reaches `onFiltersChange`, and the page draws it
once the host passes it back. The text being typed stays the page's own (the shared
`useSearchQuery`): a new `filters.q` equal to a search the page committed and the host has not
caught up with yet is its echo, and leaves the box as typed however late it arrives; a new `q` that
is neither an echo nor the box's own text (trimmed), such as a link or a step back to an earlier
search, replaces the box's text and drops a search still waiting to be reported. A host that keeps
the filters in the address passes them on every render, as the preview does.

**`onFiltersChange`** receives all three filters, `{ q, team, location }`, each `''` for "all", the
search trimmed. It is called when a committed value changes, and not when a change leaves the
filters as they were:

- a select, at once;
- the search 300 ms after the last key, at once on Enter, and at once when the clear button
  empties it;
- "Clear filters", once, with all three empty.

A report is built on the filters the page shows, so a team or location id that names nothing is
reported as `''`, and a search committed before the host has passed back a select carries that
select.

## A role's page

```tsx
<CareersJobPage
  chrome={chrome} // SiteChrome, spread onto SiteLayout
  job={job} // CareersJob
  team={team} // CareersTeam: the role's team
  careersHref="/careers" // the first crumb and "See all open roles"
  contact={{ label: 'careers@kemo.example', href: 'mailto:careers@kemo.example' }}
  apply={{ title: 'Apply for this role', description, reply, privacy }}
  onSubmit={apply} // (values: CareersApplyValues) => void | Promise<void>
/>
```

| Prop           | Type                                       | Meaning                                                                                                                                           |
| -------------- | ------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| `chrome`       | `SiteChrome`                               | The site's top bar and footer. The page spreads it onto `SiteLayout` and sets `header="sticky"` after it: the plain solid bar, pinned to the top  |
| `job`          | `CareersJob`                               | The role                                                                                                                                          |
| `team`         | `CareersTeam`                              | The role's team: the eyebrow over the title and the summary card's first fact                                                                     |
| `careersHref`  | `string`                                   | The openings page: the first crumb leads there, and so does the confirmation's "See all open roles". Both go through the chrome's `linkComponent` |
| `careersLabel` | `string`, optional                         | The first crumb's words; default "Careers"                                                                                                        |
| `contact`      | `{ label, href }`, optional                | The "Questions?" line at the foot of the summary card; not drawn without it                                                                       |
| `apply`        | `{ title, description?, reply, privacy? }` | The apply card's heading and line, the confirmation's second sentence and the privacy line; handed to `CareersApplyForm` (below)                  |
| `onSubmit`     | function                                   | The apply form's send (see "What `onSubmit` must do")                                                                                             |
| `labels`       | `Partial<CareersLabels>`                   | The page's own words: the summary card's (`summary`, `applyAction`, the `fact…` keys, `questions`)                                                |
| `applyLabels`  | `Partial<CareersApplyLabels>`              | The apply form's words, handed to `CareersApplyForm` as they are                                                                                  |

The page's words and the form's are two props because the two label sets share key names with
different meanings (each has a `count` and a `location`).

The page, top to bottom: crumbs (`Crumbs`, named "Breadcrumb": "Careers", a link to
`careersHref`, then the role's title, marked as the current page); the team's label as the eyebrow;
the role's title as the `h1` (`3xl`, `4xl` from `md`); and the tags, a list of badges: the
location, the type and, when given, the pay band. Then one column below `lg`: the summary card,
the role's text and the apply card, in that order (also the DOM and Tab order). From `lg`, two
columns: the role's text with the apply card under it (`1fr`), and the summary card (`16rem`) in
the second column, level with the text, sticking below the bar (`top: calc({sizes.14} +
{spacing.6})`, the bar's height and a gap) while the text scrolls.

- **The role's text** is `Prose` of `job.body`, not drawn when `body` is empty. `Prose` keeps its
  blocks within 40rem.
- **The summary card** is an `aside` named "About this role" (`labels.summary`): a solid button,
  "Apply for this role" (`labels.applyAction`) with a down arrow; the facts as a description list,
  Team, Location, Type, then Pay band and Posted when the role has them, two across below `lg` and
  one per row from `lg`; and, when `contact` is given, "Questions?" (`labels.questions`) and the
  address as an underlined link (a plain anchor for `mailto:`, `tel:`, `http:` and `https:`, the
  chrome's `linkComponent` for anything else). The button is the card's width on a phone and in the
  narrow column from `lg`, and its own width between `md` and `lg`, where the card runs the page's
  width.
- **The button is a link to `#apply`,** the apply card's id, so the browser brings the card below
  the bar (the theme's scroll padding, and the card's own scroll margin, which lines its top up
  with the summary card's). One animation frame after a click (Enter on the link is a click), it
  focuses the card's first `form input` that is not a file input or disabled, which is Full name
  while the form shows, or, after a send, the confirmation's heading (`h2[tabindex="-1"]`). A click
  with a modifier key (to open the link elsewhere) leaves focus alone; a frame still waiting is
  cancelled by the next click and when the page goes.
- **The apply card** is a bordered card holding `CareersApplyForm` with `apply`'s words, the role's
  title as `role`, `careersHref` as `rolesHref`, the chrome's `linkComponent`, `onSubmit` and
  `applyLabels`.

## The apply form

`CareersApplyForm` takes `title`, `description`, `role`, `onSubmit`, `reply`, `privacy`,
`rolesHref`, `linkComponent` and `labels`. It draws its heading (`title` as an `h2`, at `xl`) and
the line under it (`description`), and the `<form>` is named by that heading
(`aria-labelledby`), so it is a `form` landmark. It draws no card of its own. When the confirmation
replaces the form, the heading and its line go with it. The house pattern applies: `react-hook-form`
with `careersApplySchema` through the zod resolver, `noValidate` on the form, nothing validated
before the first Send, then each field re-validated as it changes.

The fields, in order:

| Field                     | Label key (default)                  | Required | Control                                                                                                                 |
| ------------------------- | ------------------------------------ | -------- | ----------------------------------------------------------------------------------------------------------------------- |
| Full name                 | `name` ("Full name")                 | Yes      | A text input (`autoComplete="name"`)                                                                                    |
| Email                     | `email` ("Email")                    | Yes      | An email input (`type="email"`, `autoComplete="email"`), placeholder "you@example.com"                                  |
| Where are you based?      | `location` ("Where are you based?")  | Yes      | A text input, placeholder "City, country"                                                                               |
| Link (optional)           | `link` ("Link (optional)")           | No       | A text input with the url keyboard (`inputMode="url"`, not `type="url"`), placeholder "GitHub, LinkedIn or a portfolio" |
| CV                        | `cv` ("CV")                          | Yes      | A `FileField` (below)                                                                                                   |
| Anything else? (optional) | `note` ("Anything else? (optional)") | No       | A three-row text area, placeholder "Why this role, or what we should know"                                              |

Full name and Email sit side by side from `md`, and so do "Where are you based?" and Link; below
`md` every field takes the full width. The required fields show the house asterisk; the optional
ones say "(optional)" in their label. The last row has the `privacy` line at the start and "Send
application" (a solid button at size `lg`) at the end from `md`; below `md` the line sits over a
full-width button. The privacy line is also Send's accessible description.

The rules, fixed in `careersApplySchema` (every text is trimmed first, so a field of spaces is
empty):

| Field                | Rule                                                          | Message                                                |
| -------------------- | ------------------------------------------------------------- | ------------------------------------------------------ |
| Full name            | Not empty                                                     | "Enter your name."                                     |
| Email                | A valid address (`emailSchema`)                               | "Enter a valid email address."                         |
| Where are you based? | Not empty                                                     | "Say where you are based."                             |
| Link                 | Empty, or a web address once a scheme is put in front (below) | "Enter a web address, such as https://github.com/you." |
| CV                   | A file chosen                                                 | "Attach your CV."                                      |
| Anything else?       | At most `CAREERS_NOTE_MAX` (2,000) characters                 | "Keep the note under 2,000 characters."                |

The schema's input, `CareersApplyInput`, is what the form holds, the CV as its file field's list
(`cv: File[]`); its output, `CareersApplyValues`, is what `onSubmit` receives, the first file of
that list (`cv: File`). The schema checks only that a file was chosen, not its kind or its size:
those are the file field's to judge (below). A host that reuses `careersApplySchema` on a server
must check the file's kind and size itself.

**The link.** An empty link stays empty. A link with a scheme (`https://`, `FTP://`) has the scheme
written in lower case and the rest kept as typed; a link without one loses any leading slashes and
gets `https://` in front, so `github.com/priya` becomes `https://github.com/priya`. That address is
then checked, and it is what `onSubmit` receives: it must parse as an `http:` or `https:` URL, hold
no space, have no user name or password (an email address typed here would read as one), and its
host must be a domain name of two labels or more, none empty, the last with a letter in it (the
URL parser reads `1.2` or `999` as an IPv4 address).

**The CV** is a `FileField` that takes one file: a PDF or a Word file (`application/pdf` `.pdf`,
`application/msword` `.doc`,
`application/vnd.openxmlformats-officedocument.wordprocessingml.document` `.docx`), judged by its
media type or its extension, of at most `CAREERS_CV_MAX_BYTES` (5 MB). The limit counts a
megabyte as 1024 × 1024 bytes, while a chosen file's size is written by Zag's `formatBytes` in
decimal units (a megabyte is 1,000,000 bytes), so the largest file accepted, 5,242,880 bytes, is
shown as "5.24 MB".

- **The zone** is a dashed box that is a button for the keyboard (Enter or Space opens the file
  picker, as a click does), named "CV" (the field's label). From `md` it reads "Drop your CV here
  or browse"; below `md`, where nothing is dropped, "Choose a file"; the rule, "One PDF or Word
  file, up to 5 MB" (`labels.cvHint`), sits under the words. Its description starts with
  "Required" (`labels.cvRequired`, said, not drawn), then the line under the field when there is
  one, then the rule. A click on the label opens the picker too.
- **A chosen file** replaces the zone with a row: a tile with the extension ("PDF"), the name, the
  size ("184 kB"; below 1 kB, "13 B"), "Replace" (`labels.cvReplace`), which opens the picker, and
  a remove button ("Remove priya-raman-cv.pdf", `labels.cvRemove`). The rule stays under the row. A
  file picked through "Replace" takes the chosen one's place. A pick made from the focused zone (or
  started from the label) leaves focus on "Replace", which is described by the file's name, then
  the line under the field when there is one, then the rule, so the file is read out there; remove
  brings the zone back with focus on it.
- **A refusal.** A drop or a pick that brings no usable file (the wrong kind, too large, or two
  usable files at once) changes nothing, a chosen file included, and puts a sentence in the line
  under the field: "portfolio.zip was not added: use one PDF or Word file up to 5 MB."
  (`labels.cvRefused`; "2 files were not added: …" for several). The line is a live region, so the
  sentence is announced, and the zone, while it shows, is drawn in error. The sentence stays until
  a file is accepted or removed. A drop that brings a usable file among others takes that file and
  says nothing about the rest; picking the file that is already chosen changes nothing and says
  nothing.
- **A drop on the chosen file's row** is handled by the field, by the rules of a pick: a usable file
  takes the chosen one's place, any other is refused with the sentence. The browser never opens the
  dropped file in place of the page.
- **The form's error** ("Attach your CV.") shows in the same line and marks the zone in error; while
  a refusal's sentence is showing, the line holds that sentence instead.

The states, in order:

| State   | What the visitor sees                                                                                                                                                                                                                             | Focus                                                           |
| ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------- |
| Ready   | The heading, its line and the empty fields. Nothing is validated before the first Send                                                                                                                                                            | Where the visitor puts it                                       |
| Errors  | After a Send with a field in error: each field in error has a red border and its message under it (the field is `aria-invalid` and described by the message); the drop zone's dashes turn red. From then on each field re-validates as it changes | The first field in error, in screen order (the zone for the CV) |
| Sending | Send shows a spinner and "Sending" (`labels.sending`) and is disabled (Park's `loading`) while the submit runs; every field and the file keep what they hold. Another submit (a second click, Enter in a field) does nothing until it settles     | Not moved by the form                                           |
| Failed  | `onSubmit` rejected: the shared `FormFailure` at the top of the form shows the message (below), scrolled into view; everything typed and the chosen file are still there, and Send is ready again                                                 | The alert                                                       |
| Sent    | `onSubmit` resolved: the heading, its line and the form are replaced by the confirmation                                                                                                                                                          | The confirmation's heading                                      |

- **The count.** From 1,800 characters (counted trimmed, as the limit is) the note's helper text
  reads "1,843 of 2,000" (`labels.count`), read with the field rather than announced on every key.
  Typing past the limit is not blocked: Send shows the limit's error and keeps the text.
- **The failure alert** is `FormFailure` (`components/forms/form-failure.tsx`), as on Contact:
  Park's `Alert` in the error palette, a `role="group"` named by its message and focused on mount
  (focus is the announcement), scrolled into view (`block: 'nearest'`) and clear of the pinned bar.
  Each rejection draws a new alert, so a repeated message is focused and read again. It stays until
  the next Send that passes validation. Its message is the rejection's (below), or "We could not
  send your application. Try again." (`labels.failed`).
- **The confirmation** is `FormConfirmation` (`components/forms/form-confirmation.tsx`): a tick,
  the `h2` "Application sent" (`labels.sentTitle`, focusable from script and focused on mount), then
  three lines in a `role="status"` region: "Thanks, Priya." (the first word of the name), the
  `reply` sentence and "We will write to priya@northwind.example."; then a summary list (Role, the
  `role`; CV, the file's name) and an outline "See all open roles" (`labels.allRoles`) link to
  `rolesHref`, through `linkComponent` (a plain anchor without one). There is no "send another": the
  form comes back when the page is loaded again.

### `labels`

`careersLabels` holds the words of the two pages and `careersApplyLabels` the form's; `labels` (and
`CareersJobPage`'s `applyLabels`) overrides any of them. Where a value is inserted the label is a
function. The validation messages belong to `careersApplySchema` and cannot be changed here.

`careersLabels`:

| Key             | Default                                                            | Where                                             |
| --------------- | ------------------------------------------------------------------ | ------------------------------------------------- |
| `search`        | "Search roles"                                                     | The search box's placeholder and accessible name  |
| `clearSearch`   | "Clear search"                                                     | The search box's clear button                     |
| `team`          | "Team"                                                             | The team select's label, drawn above it           |
| `allTeams`      | "All teams"                                                        | The team select's first option                    |
| `location`      | "Location"                                                         | The location select's label, drawn above it       |
| `allLocations`  | "All locations"                                                    | The location select's first option                |
| `clear`         | "Clear filters"                                                    | The count line's button and the empty result's    |
| `heroAction`    | ``(n) => `See ${n} open roles` `` ("See 1 open role")              | The hero's button                                 |
| `count`         | ``(n) => `${n} open roles` ``                                      | The count with nothing set                        |
| `filteredCount` | ``(shown, total) => `${shown} of ${total} roles` ``                | The count with a filter set                       |
| `teamCount`     | ``(n) => `${n} roles` ``                                           | Beside a team's name                              |
| `emptyTitle`    | "No open roles match"                                              | The empty result                                  |
| `emptyBody`     | "Try another search, or clear the filters to see every open role." | The empty result                                  |
| `none`          | "There are no open roles right now."                               | The roles section with no roles                   |
| `applyAction`   | "Apply for this role"                                              | A role's page: the summary card's button          |
| `summary`       | "About this role"                                                  | A role's page: the summary card's accessible name |
| `factTeam`      | "Team"                                                             | A role's page: the facts                          |
| `factLocation`  | "Location"                                                         | A role's page: the facts                          |
| `factType`      | "Type"                                                             | A role's page: the facts                          |
| `factPay`       | "Pay band"                                                         | A role's page: the facts                          |
| `factPosted`    | "Posted"                                                           | A role's page: the facts                          |
| `questions`     | "Questions?"                                                       | A role's page: before the contact address         |

The numbers in the functions are written with `formatCount` (`1,204`), and "role" is singular for
one.

`careersApplyLabels`:

| Key                   | Default                                                                          | Where                                                |
| --------------------- | -------------------------------------------------------------------------------- | ---------------------------------------------------- |
| `name`                | "Full name"                                                                      | Field label                                          |
| `email`               | "Email"                                                                          | Field label                                          |
| `emailPlaceholder`    | "you@example.com"                                                                | Placeholder                                          |
| `location`            | "Where are you based?"                                                           | Field label                                          |
| `locationPlaceholder` | "City, country"                                                                  | Placeholder                                          |
| `link`                | "Link (optional)"                                                                | Field label                                          |
| `linkPlaceholder`     | "GitHub, LinkedIn or a portfolio"                                                | Placeholder                                          |
| `cv`                  | "CV"                                                                             | Field label, and the zone's accessible name          |
| `cvHint`              | "One PDF or Word file, up to 5 MB"                                               | In the zone and under a chosen file                  |
| `cvDrop`              | "Drop your CV here or"                                                           | The zone from `md`, before `cvBrowse`                |
| `cvBrowse`            | "browse"                                                                         | The zone from `md`                                   |
| `cvChoose`            | "Choose a file"                                                                  | The zone below `md`                                  |
| `cvReplace`           | "Replace"                                                                        | The chosen file's control that opens the picker      |
| `cvRemove`            | ``(name) => `Remove ${name}` ``                                                  | The chosen file's remove button                      |
| `cvRequired`          | "Required"                                                                       | Said, not drawn: the start of the zone's description |
| `cvRefused`           | `(names) => "portfolio.zip was not added: use one PDF or Word file up to 5 MB."` | Under the CV after a refusal                         |
| `note`                | "Anything else? (optional)"                                                      | Field label                                          |
| `notePlaceholder`     | "Why this role, or what we should know"                                          | Placeholder                                          |
| `count`               | `(length, max) => "1,843 of 2,000"` (en-GB grouping)                             | Under the note from 1,800 characters                 |
| `send`                | "Send application"                                                               | The button                                           |
| `sending`             | "Sending"                                                                        | The button while the submit runs                     |
| `failed`              | "We could not send your application. Try again."                                 | The alert when the rejection carries no message      |
| `sentTitle`           | "Application sent"                                                               | The confirmation's heading                           |
| `thanks`              | ``(firstName) => `Thanks, ${firstName}.` ``                                      | The confirmation's first line                        |
| `writeTo`             | ``(email) => `We will write to ${email}.` ``                                     | The confirmation's last line                         |
| `summaryRole`         | "Role"                                                                           | The summary's first row                              |
| `summaryCv`           | "CV"                                                                             | The summary's second row                             |
| `allRoles`            | "See all open roles"                                                             | The confirmation's link                              |

### What `onSubmit` must do

- **It receives `CareersApplyValues`**, `{ name, email, location, link, cv, note }`. `name`,
  `email`, `location` and `note` are trimmed strings (`note` is `''` when left empty); `link` is
  `''` or the full address described above; `cv` is the chosen file, the browser's `File`.
- **The `File` is the host's to upload.** The library never reads its bytes or sends it anywhere.
  Send it with the rest, in a `FormData` body for example (below).
- **It is called only with valid values,** and never twice at once from one form: while a submit
  runs, the button is disabled and another submit of the form does nothing.
- **To confirm, return or resolve.** A plain return counts as success.
- **To fail, throw or reject.** An `Error`'s message, or a non-empty string, is the whole alert, so
  write it for the visitor (the preview's says what to do next). A rejection without a message
  shows `labels.failed`. The form keeps everything, the file included, and does not retry: the
  visitor presses Send again.
- **It must settle.** The form has no timeout: until `onSubmit` settles, Send stays in its loading
  state.
- **It comes from a client component.** The three components are client components, and Next
  requires the props passed to one from a server component to be serializable. `onSubmit`,
  `jobHref` and `onFiltersChange` are functions, and the only function that can be passed that way
  is a Server Function. So render the pages from a `'use client'` file, as the preview's demos do
  (`apps/preview/src/components/careers/careers-demo.tsx`).
- **A Server Function passed straight in** crosses that boundary, but an error it throws reaches the
  browser, in a production build, with its message replaced by React's generic one, and the form
  would show that as the alert. As on Contact (see [Contact page](contact-page.md), "What
  `onSubmit` must do"), return a result from the Server Function and throw the visitor's sentence
  from a client wrapper.
- **`fetch` resolves on an error status.** A 500 resolves like a 200, so without a check the form
  shows "Application sent" for an application that was not received: check `response.ok` and
  throw. A network failure rejects with the browser's own `TypeError` (Chrome's message is "Failed
  to fetch"), which the form would show as the alert: catch it and throw a sentence of your own.

  ```tsx
  'use client'
  async function apply(values: CareersApplyValues) {
    const body = new FormData()
    for (const [key, value] of Object.entries(values)) body.append(key, value)
    let response: Response
    try {
      response = await fetch('/api/applications', { method: 'POST', body })
    } catch {
      throw new Error('We could not reach our server. Check your connection and try again.')
    }
    if (!response.ok) throw new Error('We could not send your application. Try again in a minute.')
  }
  ```

- **A send that settles after the form has gone** (the visitor left the page) changes nothing on
  screen.
- **Delivery is the host's:** the library never calls a network or fires a toast. Virus scans,
  resume parsing, spam protection and rate limits are not part of the form.

### The form on its own

`CareersApplyForm` draws its heading and line, the form, and the confirmation in their place after
a send; it draws no card (the role's page puts it in one). It needs `title`, `role`, `reply`,
`rolesHref` and `onSubmit`; without `linkComponent`, "See all open roles" is a plain anchor. The
CV's kinds and size, the note's limit and the count's threshold are fixed in the form and its
schema.

## Limits

- `defaultFilters` is read when the page mounts, so a later change does not move the filters; a host
  that keeps them in the address passes `filters` instead. Give `filters` for the page's whole life
  or not at all: the page does not update its own filters while it is controlled.
- No team or location id may be `"*"`, the selects' "all" value.
- A role whose `team` names none of `teams` is neither drawn nor counted.
- The search matches a role's title and its team's name, not its text.
- The confirmation's heading is an `h2`: `FormConfirmation` takes a `headingLevel`, but
  `CareersApplyForm` does not pass one, and the summary card's button looks for an `h2` in the
  apply card.
- The validation messages are fixed in `careersApplySchema`, the CV's kinds and size in the form;
  `labels` reaches neither.
- From `lg` the role's text stops at `Prose`'s 40rem while the apply card fills the column, and at
  the very foot of a short, wide window the summary card leaves with its column (C2 and C3 in
  [Known issues](known-issues.md)).
- Focus, the scrolled alert and hash targets land below the pinned bar through the theme's scroll
  padding, which is applied through `html:has(...)`: a browser without `:has()` can leave them
  under the bar (M15).
- A `SiteLayout` rendered from a server component needs a `linkComponent` that can cross into a
  client component, such as Next's `Link` (M13).
- The in-page links, the hero's "See 8 open roles" (`#open-roles`), the summary card's "Apply for
  this role" (`#apply`) and `SiteLayout`'s skip link (`#main`), are plain anchors. The browser's
  jump through one adds a history entry whose state is `null`, and Next's App Router does nothing
  on Back or Forward onto such an entry: Back to it from another page changes the address and
  leaves that page on screen. So a Next host hands the entry to the router when the jump is made:
  on `hashchange`, when `history.state` is `null` and only the fragment changed, it calls
  `history.replaceState(history.state, '', location.href)`, and Next's patched `replaceState` has
  the router write its own state onto the entry. The preview does this for every page, once, in its
  root layout (`InPageLinkHistory`, `apps/preview/src/components/in-page-link-history.tsx`).
  The hand-over has limits of its own (known issue C23).

Not included: other layouts, a pager, sorting or a "type" filter, closed or expired roles, saved
drafts, sign-in, an application status page, several files in one application, uploading (no
progress bar, virus scan or resume parsing), and localisation.

## In the preview

`/careers` (`apps/preview/src/app/careers/page.tsx`, titled "Careers" inside the preview's title
template) renders `CareersListDemo`, and `/careers/[job]`
(`apps/preview/src/app/careers/[job]/page.tsx`) prerenders a page per mock role
(`generateStaticParams`, with `dynamicParams = false`), titles each with the role's title, and
answers 404 for any other slug. Both demos are in
`apps/preview/src/components/careers/careers-demo.tsx` (`'use client'`), with the preview's site
chrome. The preview panel lists them as "Careers: open roles" and "Careers: a role" under "Pages".

- **`?q=`, `?team=` and `?location=`** are read with `useSearchParams` inside `Suspense`, so they
  work in the static export: the prerendered page is the fallback, the list with no filters, and in
  the browser the page is drawn with the address's filters, passed as `filters` on every render. A
  missing parameter is "all", a repeated one takes its first value, and an id that names nothing
  reads as "all". `onFiltersChange` writes them back with `history.replaceState`, so filtering adds
  no history entry: a filter that is "all" is left out, and the URL is the query alone with the
  address's hash kept (`?team=engineering#open-roles`), or the address's own path and hash when no
  filter is set, so the export's base path and trailing slash stay as they are. Next's router
  follows the new query without a navigation, and the page is never keyed on the query, so it stays
  mounted and keeps what is being typed. The bar's Careers link, Back and Forward bring the list in
  step with the address.
- **The content** is in `apps/preview/src/lib/mock-careers.tsx`: the approved playback's copy for
  the openings page, with About's head count (38 people, "thirty-eight") in place of the playback's
  34 so the two pages agree; six teams (Engineering, Design, Community, Customers, Product,
  Operations), three locations (Europe, Africa, Asia-Pacific) and eight roles, a role open anywhere
  listing all three. Each role's text has five sections ("The role", "What you will do", "What we
  look for", then "How we hire" and "What you get", the last two the same in every role); posted
  dates are fixed strings. `careersApply` holds the apply card's words and `careersContact` the
  "Questions?" address, `careers@kemo.example`.
- **The "fail" convention.** `mockApplySubmit` waits `careersDelayMs` (600 ms), then resolves. When
  the name contains "fail", in any case, it rejects after the same wait with "We could not send
  your application. Nothing was lost: try again, or write to careers@kemo.example.", which the alert
  shows. It never reads the CV, and nothing is uploaded.
- **"Don't see your role?"** leads to `/contact/side-by-side?topic=other` (Contact with "Something
  else" chosen): `/contact` drops the query when it redirects, so the layout is named.
- **The chrome** is `useSiteChrome()` in `apps/preview/src/lib/site-chrome.tsx`, shared with the
  About and Contact pages: Careers is in the nav (About, Blog, Community, Contact, Careers) and in
  the footer's Company group (About, Blog, Careers). A nav item is current when the path is its
  href or starts with its href and a `/`, so Careers is marked on the openings page and on every
  role's page. About's "See open roles" (in its hero and its closing band) and the phone menu's
  "See open roles" lead to `/careers`.
- **The tests** are `apps/preview/e2e/careers.spec.ts` and the Pages smoke suite's Careers checks;
  see [Development](development.md).
