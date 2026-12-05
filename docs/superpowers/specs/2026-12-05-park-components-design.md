# Remaining Park UI components, the component reference pages and the Settings demo

Date: 2026-12-05. Status: all three mockup screens approved in the visual brainstorm. Everything under
"Our calls" was decided by the author of this document, not by the owner.

Builds on: `docs/superpowers/specs/2026-12-04-example-families-roadmap.md` (Phase 0.2, and its last section,
which overrides the earlier text) and `docs/shared-pieces.md`.

Mockups (fragments for the brainstorm frame; they render standalone in a browser):

- `docs/superpowers/specs/assets/2026-12-05-component-pages-layouts.html` (option C chosen)
- `docs/superpowers/specs/assets/2026-12-05-settings-layouts.html` (option B chosen)
- `docs/superpowers/specs/assets/2026-12-05-settings-tabs-playback.html` (approved as shown)

## Intent

The design system has 42 Park UI components and shows about 20 of them. Park's registry has 21 more that
every later example family needs (pickers, overlays, uploads, toasts, splitters). This phase syncs those 21,
shows all 63 on reference pages people can move around in, and puts the new ones to work in one realistic
console screen, so the next fourteen phases can use any Park component without first porting it.

| Part            | What it is                                                                              |
| --------------- | --------------------------------------------------------------------------------------- |
| Sync            | The 21 remaining registry components, ported to Panda v2, lint and type clean, exported |
| Reference pages | Nine group pages at `/components/<group>` with a tab strip and an "On this page" rail   |
| Settings demo   | Five routed tabs at `/settings` inside the console shell, preview-only                  |
| Carried fixes   | Dropdown layering under the Drawer (H1, P4) and the static-extraction gap (L13)         |

## Goals, non-goals, anti-goals

**Goals**

- All 21 components sync through `scripts/park-ui/sync.mjs`, with every upstream gap closed by a port
  transform that has a test and a line in `docs/park-ui.md`.
- Every export of `packages/ui/src/components/ui/index.ts` has a section on exactly one reference page, and a
  test fails when a component is added without one.
- Each existing reference section shows the variants, sizes and states its recipe defines (the gaps today:
  Button `2xs`/`xl`/`2xl`, Badge sizes, Alert variants and statuses, Card, Input, Checkbox, Link, Skeleton).
- The Settings demo uses each new component the playback names, in a control that visibly does something.
- A host without `staticCss: { recipes: '*' }` gets CSS for every variant the library's own pages and shared
  pieces render (closes L13).
- Selects, menus, comboboxes, date pickers and color pickers open above a Drawer or Dialog without a
  per-use `zIndex`.

**Non-goals**

- New exported library components. `FileField` and other form-field wrappers arrive with the family that
  needs them (Careers); Settings uses the Park components directly.
- Persistence, real uploads, real two-step verification, or re-theming the console from the Appearance tab.
- Components Park does not ship (`tree-view`, `steps`, `tour`, `qr-code`, `signature-pad`) and Ark parts Park
  does not wrap (`Carousel.ProgressText`, `DatePicker.ValueText`, week numbers and the rest).
- A page per component, component search, or prop tables.
- Localisation.

**Anti-goals** (it fails even if it works)

- A synced Park file edited by hand.
- A reference page that silently lacks an installed component.
- A Settings control that changes nothing the visitor can see.
- A variant that renders only because the preview pre-generates every recipe.
- An existing page that looks different afterwards, other than the component pages themselves and the side
  nav's Settings link.

## Constraints

- The roadmap's rules and the Phase 0.1 lessons bind: no hand edits to synced files; tokens only; static
  style props; shared modules never import `pages/**`; the root barrel names its `lib/` exports; a wrapper
  passes recipe variants as literal values or is tracked by the recipe's `jsx` list; "no visual change" is
  proved against a same-day baseline capture, not the committed PNGs.
- No new npm dependencies, in the library or the preview: everything the 21 components need is installed
  (`@ark-ui/react` 5.40, `lucide-react`). The registry's `file-upload` lists `@/components`, which is an
  import alias, not a package. This supersedes the roadmap's call to promote `@internationalized/date` for the
  date picker: the helpers a host needs are re-exported from `@kemo/ui` instead (see Components and API).
- The preview depends only on `@kemo/ui`, `lucide-react`, `next`, `next-themes` and React. It cannot import
  `react-hook-form`, `zod` or `@ark-ui/react`, and this phase does not add them.
- New public names arrive through `export * from './components/ui'`; `public-exports.test.ts` and
  `public-types.test.ts` are extended, never trimmed.
- The preview imports the library only from the `@kemo/ui` root.
- One commit per task on `main`; e2e and gallery share port 3100; the owner's dev server on 3000 is left alone.

**What the research found** (verify anything marked inferred; the full notes are in
`.superpowers/research/2026-12-04-park-components.md` if that scratch file still exists):

| File                                | Gap the port must close                                                                                                                                                                 |
| ----------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `file-upload.tsx`                   | `import { Span } from '@/components/ui'` (no such alias in the library); `acceptedFiles[0].name` under `noUncheckedIndexedAccess`; an empty interface that trips `no-empty-object-type` |
| `color-picker.ts`, `date-picker.ts` | `animation: 'fadeIn …'` / `'fadeOut …'`; the theme's keyframes are `fade-in` / `fade-out`                                                                                               |
| `accordion.ts`                      | `colorPalette.focusRing` is not a token                                                                                                                                                 |
| `date-picker.ts`                    | `colorPalette.solid`, `colorPalette.contrast` are not tokens                                                                                                                            |
| `slider.ts`                         | `ringColor: 'colorPalette.solid'`; `ringOffsetColor` is not a utility; `bg` is not a token                                                                                              |
| `radio-card-group.ts`               | `gray.subtle.border` is not a token                                                                                                                                                     |
| `color-picker.ts`                   | raw `var(--colors-border-emphasized)` and `var(--colors-bg-default)`, neither of which exists                                                                                           |
| `slider.tsx`                        | the recipe has an `orientation` variant but `Slider.Root` does not forward it to Ark (inferred)                                                                                         |
| `image.tsx`                         | `objectFit={fit}` and the `align` prop are runtime values, so Panda extracts no CSS for them; recipes are not involved, so the preview's `staticCss` does not hide it                   |

Recipes that stack at `dropdown` (1000), below Drawer and Dialog (`modal`, 1400): `select` and `menu` today;
`combobox`, `date-picker` and `color-picker` incoming. `popover` and `hover-card` already stack at `popover`.

Ark 5.40 reads the real clock in the date picker (the "today" marker, the month shown when the field is
empty, and its named presets such as `last7Days`), with no prop to override it. Zag gives a `loading` toast
no time limit, and Park's `Toaster` shows a close button only when a toast is `closable`.

## Approaches

1. **Sync in small batches grouped by the fix they share, transforms first (chosen).** A first task adds the
   layering transform and re-ports the existing recipes with no new component; each later batch syncs two to
   four components with the transforms they need and is checked on its own. A regression is traceable to a
   handful of files, and a batch can be reviewed in one sitting.
2. **Sync all 21 at once, then fix.** One large diff of about 40 generated files plus fixes; a reviewer cannot
   tell a port defect from an upstream quirk, and one failing file blocks every other.
3. **Fix the synced files by hand after syncing.** Fastest today and ruled out by the repo's rule: the next
   sync would overwrite the fixes without a trace.

Upstream gaps are closed by port transforms (renaming to tokens and keyframes the theme has), not by adding
tokens to the theme to match Park's names: the theme's token set is a public contract, and the gaps are
mistakes in the registry files.

## The look

### Component reference pages (mockup C)

- Standalone, outside the console shell, as today. A centred column with a right-hand rail from `lg` up; the
  rail is hidden below `lg`.
- Top to bottom: the `h1` "Components" with one muted context line; a tab strip of nine links that scrolls
  sideways when it does not fit (the shared `RouteTabs`); then one section per component.
- A section is an `h2` with the component's name in sentence case ("Date picker"), an `id` in kebab case
  (`date-picker`) and its examples in rows. Skeleton's section also shows `SkeletonCircle` and `SkeletonText`;
  Toast's section is the `Toaster` and `toaster` exports. A component with more than one axis gets a small muted label per
  row ("Variants", "Sizes", "States"). Examples are live components, not pictures.
- The rail is the shared `OnThisPage`: the page's component names, the one in view marked.
- Overlay sections (dialog, drawer, popover, hover card, tooltip, menu, toast) show a trigger button that
  opens the real overlay; nothing is open on load. The same holds for every picker with a popover (select,
  combobox, date picker, color picker): closed on load, with a preset value, so no page depends on the day
  it is viewed.

The nine groups and their order (tabs and routes):

| Route                      | Tab        | Components                                                                                                                                                                    |
| -------------------------- | ---------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `/components/buttons`      | Buttons    | Button, IconButton, ButtonGroup, CloseButton, ToggleGroup, SegmentGroup                                                                                                       |
| `/components/forms`        | Forms      | Field, Fieldset, Input, InputGroup, InputAddon, PasswordInput, Textarea, NumberInput, PinInput, Editable, TagsInput, Checkbox, RadioGroup, RadioCardGroup, Switch, FileUpload |
| `/components/pickers`      | Pickers    | Select, Combobox, DatePicker, ColorPicker, Slider, RatingGroup                                                                                                                |
| `/components/overlays`     | Overlays   | Dialog, Drawer, Popover, HoverCard, Tooltip, Menu, Toast                                                                                                                      |
| `/components/navigation`   | Navigation | Tabs, Breadcrumb, Pagination                                                                                                                                                  |
| `/components/data-display` | Data       | Table, Badge, Avatar, Progress, Code, Kbd, DisplayValue, Clipboard, Carousel, Image                                                                                           |
| `/components/surfaces`     | Surfaces   | Card, Alert, Accordion, Collapsible, Skeleton, Spinner, Loader, ScrollArea, Splitter                                                                                          |
| `/components/typography`   | Type       | Heading, Text, Link, Icon                                                                                                                                                     |
| `/components/layout`       | Layout     | AbsoluteCenter, Group, Span                                                                                                                                                   |

### Settings demo (mockup B, tabs as played back)

- Inside the console shell, on the side nav's Settings item (its `href` becomes `/settings`).
- `PageHeader` "Settings" with the context line "Your profile, how the console looks, and how it reaches
  you"; a strip of five tabs that are links; then the active tab's cards.
- Cards are Park `Card`s with a title, a one-line description, a body and, where the tab saves explicitly, a
  footer with the buttons on the right. Single-column tabs cap their width (about 34rem); the Data tab is two
  columns from `lg`.

| Tab           | Route                     | Cards                                                                                                                                                                                                                                |
| ------------- | ------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Profile       | `/settings`               | Profile: avatar with a drop zone, Display name (editable in place), User ID (read-only with Copy), Website (input with an `https://` addon); footer Reset, Save profile                                                              |
| Appearance    | `/settings/appearance`    | Appearance: Theme (toggle group Light / Dark / System), Accent (color picker with swatches and a hex field), Layout (three radio cards: Comfortable, Compact, Wide), Text size (slider, 12–18 px); footer Reset, Save appearance     |
| Security      | `/settings/security`      | Two-step verification: six-box code, Recovery codes with Copy; footer Cancel, Turn on. Sessions: one row per device, a hover card on the device name, Sign out behind a popover confirmation                                         |
| Notifications | `/settings/notifications` | Delivery: Channels (toggle group Email / Slack / SMS, multiple), Time zone (combobox), Pause until (date picker). Below it an accordion of three event groups (Deployments, Incidents, Access changes), each a list of switches      |
| Data          | `/settings/data`          | Export: date range with presets, a collapsible "Advanced options" (delimiter, include system events); footer Export. Feedback: a five-star rating and Send. Delete workspace: a danger button that opens the existing confirm dialog |

## Behaviour

**Reference pages**

- `/components` redirects to `/components/buttons`. An unknown group is a 404.
- The four existing routes keep their paths. Their sections move only where the group table moves them (Badge
  to Data).
- Every example is operable with the keyboard and announces what Ark gives it; the page adds no behaviour of
  its own beyond local state for controlled examples.
- The Toast section has buttons that fire a toast of each type (info, success, warning, error, loading).
  The loading toast resolves to a success toast after two seconds; every toast the preview fires is closable
  and lasts five seconds.

**Settings**

- State lives in a reducer mounted in the route's `layout.tsx`, so it survives moving between tabs and
  resets on reload. Mock data is deterministic: no random values, and the demo's own "today" is the fixed
  date 5 December 2026 (UTC); times are absolute UTC. Date pickers always hold a value, so they open on a
  known month; the range presets are explicit ranges computed from the demo's today, not Ark's named presets.
  The real-day marker inside an opened calendar is Ark's and is accepted; no screenshot shows an open
  calendar.
- **Saving.** Profile, Appearance and two-step verification save with their button: a 300 ms mock delay, the
  button shows its loading state, then a success toast ("Profile saved"). A Display name or Website that
  contains "fail" rejects: the form shows its error inline and an error toast appears. Reset returns the card
  to the last saved values.
- **Save on change.** The notification switches, the channels, the time zone and "Pause until" save as they
  change, each with a toast naming what changed ("Weekly digest off").
- **Profile.** The drop zone accepts one PNG or JPEG up to 2 MB; a larger or other file is rejected with a
  message under the zone; an accepted file replaces the avatar preview at once and is saved with the card.
  Display name edits in place (Enter or blur commits to the form, Escape cancels). Copy confirms in place
  ("Copied") and through a polite live region.
- **Appearance.** The controls change the demo's own state and a preview strip inside the card: a small
  panel with a heading, two list rows and a button. The strip is forced light or dark by Theme (System
  follows the page), takes the Accent on its button and focus ring, the Text size on its text, and the Layout
  on its row padding and width (Comfortable, Compact, Wide). Nothing outside the strip changes: the controls
  do not re-theme the console.
- **Security.** "Turn on" is `aria-disabled` until six digits are entered; a code ending in `0` is rejected
  as wrong (the demo's failure path); a correct code swaps the card to "Two-step verification is on" with a
  Turn off button. Sign out opens a popover ("Sign out iPhone · Safari?") with Cancel and Sign out; confirming
  removes the row and returns focus to the sessions list. The current device has no Sign out.
- **Notifications.** "Pause until" cannot be before the demo's today. The accordion opens one group at a
  time; the first is open on load.
- **Data.** A preset fills the range; Export is `aria-disabled` without a complete range; exporting shows a
  loading toast that resolves to "Export ready" (nothing downloads). Send needs at least one star. Delete
  workspace opens the confirm dialog; confirming closes it with the toast "Nothing was deleted. This is a
  demo."
- An unknown tab is a 404.

**Toasts.** The preview mounts Park's `Toaster` once in its root layout. Library pages never fire toasts
(roadmap call 5); the Settings demo and the Toast reference section do.

## Components and API

**Library (`packages/ui`)**

- 21 new files under `src/components/ui/` and 19 recipes under `src/theme/recipes/`, written by the sync.
  Barrel exports as the registry defines them: namespaces (`Accordion`, `Carousel`, `Clipboard`,
  `Collapsible`, `ColorPicker`, `Combobox`, `DatePicker`, `Editable`, `FileUpload`, `HoverCard`, `PinInput`,
  `Popover`, `RadioCardGroup`, `RatingGroup`, `Slider`, `Splitter`, `ToggleGroup`) and named exports
  (`DisplayValue`, `Image`, `InputAddon`, `Toaster`, `toaster`).
- `scripts/park-ui/port.mjs` gains the transforms below, each with a case in its node test:
  - `raiseDropdownLayer`: in recipe files, `zIndex: 'dropdown'` becomes `'popover'` and `'zIndex.dropdown'`
    becomes `'zIndex.popover'`. Then the three workarounds go: `<Select.Content zIndex="popover">` in
    `components/forms/form-fields.tsx` and `widgets/data-table/data-table-filters.tsx`, and the `raised` prop
    of the preview's `DemoSelect` (`apps/preview/src/components/console/console-frame.tsx`), which is the
    select the layering test uses.
  - Token and keyframe renames for the gaps in the research table.
  - The three `file-upload.tsx` fixes.
- `packages/ui/panda.config.ts`: the dialog recipe (a slot recipe, so through `slotRecipes`) also tracks
  `EntityDialog`, and the input recipe tracks the form fields that pass `Input` props through, the way the
  button recipe tracks `LinkButton`. `panda-manifest.test.ts` gains a row for every dialog size the Access
  page uses. No library call site passes a `size` or `variant` to a form field, so for the fields the test
  asserts the built preset's tracked names instead (`dist/panda/preset.mjs`), which is what makes a host's
  own literal props extractable.
- An `image.tsx` transform moves the runtime `fit` and `align` values to an inline `style`
  (`objectFit`, `objectPosition`), so the props work in every host.
- The root barrel re-exports the two Ark helpers a host needs to hold these components' values, beside
  `createListCollection` and `Portal`: `parseColor` (color picker values are `Color` objects) and `parseDate`
  (date picker values and `min`/`max` are `DateValue`s).
- L13, dialogs: `pages/access/entity-tab.tsx` passes `size={size}` from a runtime value. It becomes a
  conditional between literal sizes, with no change to what renders; `EntityDialog` itself does the same
  internally where it forwards `size` to `Dialog.Root`.
- No other library source changes. No new shared component.

**Preview (`apps/preview`)**

- `src/lib/component-groups.ts`: the nine groups in order, each `{ id, tab, title, sections }`, where a
  section is `{ title, exports: string[] }`: the section's heading and the export names from
  `components/ui/index.ts` it covers (Skeleton covers `Skeleton`, `SkeletonCircle`, `SkeletonText`; Toast
  covers `Toaster`, `toaster`). It drives the tab strip, the panel's Components section, the gallery
  manifest's component shots and the coverage test.
- `src/app/components/layout.tsx`: the column, the `h1`, the tab strip and the rail around each group page.
  `src/app/components/[group]/…` or nine route folders, whichever keeps each page a plain server component
  with client islands for the interactive examples.
- `src/app/settings/layout.tsx` (the reducer shell inside `ConsoleFrame active="settings"`),
  `src/app/settings/[[...tab]]/page.tsx`, `src/components/settings/*` (one file per tab, plus the shell),
  `src/lib/mock-settings.ts`, `src/lib/settings-reducer.ts` with its node test.
- `src/app/layout.tsx` mounts `Toaster`.

## Preview

- **Panel.** The Components section lists the nine group pages in tab order. "Settings" joins the Pages
  section after "Access".
- **Side nav.** The Settings item links to `/settings`.
- **Gallery.** The `components` family becomes nine shots (the four existing ids keep their names). A new
  `settings` family has five shots, one per tab, with the Notifications shot's first accordion group open and
  the Profile shot taken after a save so a toast is in frame (the preview's toasts last five seconds). No
  shot shows an open calendar. Guide: `docs/settings-demo.md`.
- **Docs.** `docs/park-ui.md` lists the new transforms. `docs/settings-demo.md` describes the demo and what
  it is not. `docs/known-issues.md`: H1 and L13 are removed when fixed; P4 loses its layering clause and keeps "`Alert.Indicator` has no children slot"; new leftovers get rows. README:
  the Documentation table and roadmap item.

## Tests

**Unit, library**

- A node test per port transform (input source in, expected source out, idempotent on a second pass).
- One render test per new component: its smallest valid composition mounts in jsdom without a console error
  and exposes the role and name a user would look for (a slider is a `slider`, a combobox a `combobox`, a
  pin input six textboxes, and so on). `InputAddon` and `DisplayValue` have no role; their tests assert the
  text they render. `Image` asserts the inline `objectFit` for a given `fit`.
- `panda-manifest.test.ts`: a row for each dialog size the Access page renders, and an assertion that the
  built preset tracks `EntityDialog` and the form fields.
- `public-exports.test.ts` and `public-types.test.ts` gain the new names.

**Unit, preview (node)**

- `component-groups.test.ts`: every export name in `packages/ui/src/components/ui/index.ts` appears in the
  `exports` of exactly one section; no section lists a name that is not exported; section titles are unique
  across the nine groups.
- `settings-reducer.test.ts`: each action, including the failure paths.

**E2E**

- `components.spec.ts`: each of the nine routes returns 200 with one `h1`, no console errors and no sideways
  scroll at 375px; inside `main`'s sections each renders one `h2` per section in its group (the rail has its
  own "On this page" heading), and the rail lists the same names; the
  tab strip links to all nine and marks the current one; `/components` redirects; an unknown group is a 404;
  dark theme; a toast fires from the Toast section.
- `settings.spec.ts`: the five tabs are links and each has its own URL; state survives a tab change; save
  Profile (toast), the "fail" path, Reset; a 3 MB file is rejected and a small PNG is accepted; Copy; the
  code enables Turn on at six digits, rejects a code ending in `0`, accepts another; Sign out through the
  popover and focus after it; a switch saves with a toast; the date picker refuses a past day; a preset fills
  the range; the delete dialog's two paths; an unknown tab is a 404; 375px; dark theme.
- A layering test: at a phone width, the workspace select in the console's mobile nav Drawer opens above the
  Drawer and an option can be clicked, now that `DemoSelect` no longer raises it.
- The replaced smoke test "component pages show every Park component" is removed in favour of the two
  above.

**Visual.** A same-day baseline of the families whose pages should not change (auth, dashboard, status,
access, deployments, blog, forum) captured from the commit before the phase; every one of those PNGs is
byte-identical afterwards, apart from differences confined to the side nav's Settings link target (none are
expected, since the link's look does not change).

## Decisions (owner)

1. Reference pages: nine group pages with a tab strip and an "On this page" rail (option C).
2. Settings: tabs across the top, one section per route (option B).
3. The five tabs' contents and component placement as played back.
4. Settings is preview-only, not a library page family.
5. Appearance controls are for show; they do not re-theme the console.
6. The nine groups and which components sit in each.

## Our calls

1. The reference pages keep the `h1` "Components" on all nine routes, as mocked up; the document title names
   the group ("Pickers · Components").
2. Badge moves from Buttons to Data; nothing else moves out of an existing page.
3. Toasts stay at Park's default placement (bottom end). They cover the preview panel's floating trigger
   for the few seconds they show; that is preview chrome, recorded as a known issue, not a reason to change
   the library's default.
4. The Appearance tab shows a small preview strip so its controls visibly do something without re-theming.
5. Failure paths: "fail" in a text field, a verification code ending in `0`, a file over 2 MB. Each is in the
   guide.
6. Settings holds its form state in the reducer and validates there (a required display name, a website
   that parses as a host name): the preview cannot import `react-hook-form` or `zod`, and a preview-only demo
   is not a reason to add them. It uses the shared form fields where they take plain props (`TextField`
   does: a label, an error and `Input` props) and the Park components directly where a shared field needs
   `react-hook-form` or does not exist.
7. Sync order: layering transform; popover and hover-card; collapsible, splitter, carousel, accordion;
   input-addon, pin-input, editable, clipboard; toggle-group, rating-group, radio-card-group, slider;
   display-value, image; combobox, date-picker, color-picker; file-upload; toast. Then L13, the reference
   pages, Settings.
8. `slider`'s vertical orientation: fixed by a transform if it is a one-line forward; otherwise a known-issues
   row and the reference page shows horizontal only.
9. The registry's `popover` wraps `Popover.Root` as its `RootProvider` (an upstream slip `drawer.tsx`
   shares): left as synced, with a known-issues row.
10. `parseColor` and `parseDate` are re-exported from `@kemo/ui`, as `createListCollection` and `Portal`
    already are, so neither the preview nor a host imports Ark to hold a color or a date. This replaces the
    roadmap's plan to add `@internationalized/date` as a direct dependency for the date picker.
11. The demo's today is fixed at 5 December 2026 and every date picker holds a value; presets are explicit
    ranges. An opened calendar still marks the real day (Ark offers no override), so no screenshot or test
    depends on an open calendar's "today".
12. The Appearance preview strip reflects all four controls (theme, accent, layout, text size), so none of
    them is a control that changes nothing.
13. The preview's toasts are closable and last five seconds; a loading toast always resolves.
14. L13 is closed with two small library edits (`entity-tab.tsx` and `entity-dialog.tsx` pass literal dialog
    sizes) plus recipe tracking; nothing rendered changes.
15. `Image`'s `fit` and `align` move to an inline style through a port transform, and the Profile avatar
    preview uses `Image`.

## Left to the builder

- The exact transform implementations and whether `file-upload`'s empty interface is closed by a transform
  or an ESLint override.
- Which form fields need tracking for L13 and how the config expresses it.
- The examples on each reference section beyond "every variant, size and state the recipe defines".
- Route file layout for the nine group pages, and where client islands are split.
- Mock content for Settings (names, devices, time zones, event names) and toast wording beyond the strings
  quoted here.
- Card widths and gaps, within the existing console look.
