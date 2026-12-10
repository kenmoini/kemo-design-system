# Example families roadmap: fifteen new example sets for `@kemo/ui`

Date: 2026-12-04. Status: approved in the plan review (builder check applied). Everything under "My calls"
was decided by the author of this document and read by the owner at approval; a family's own spec may
overturn a call that concerns it.

## Context

`@kemo/ui` ships eight page families today (auth, status, console, access, resources, deployments, blog,
forum) plus the app shell and widgets. The owner wants fifteen more example sets, built with the same
process as before (research, questions, browser mockups, spec, plan, subagent execution with per-task
commits on `main`), and wants the shared pieces identified up front so nothing is built twice.

This file is the umbrella design and the roadmap. It does not replace per-family specs: each family still
gets its own mockup session, spec and plan when its turn comes. It fixes the order, the shared pieces and
who builds each one, the scope of each family, and the rules every family follows.

## Decisions (owner, 2026-12-02 to 2026-12-04)

1. **"Both" is decided per family.** Docs, Chat and LLM chat are one set of pages that mounts in either
   shell. Pricing, Storefront, Marketplace and LMS get two faces with different pages: a public site and a
   console side.
2. **Variations:** one design per family. About, Contact, Careers and public Pricing get two or three
   layouts each.
3. **Editor:** a source pane plus a read-only rendered preview (not editable rich text).
4. **Execution:** one family at a time on `main`, after a shared-foundations phase. No worktrees.
5. **Mockups:** one browser mockup session per family (direction, then treatment), as blog and forum had.
6. **Park components:** extend the standalone `/components/*` reference pages and also add a console demo
   that uses the new components in a realistic screen.
7. **Order:** dependency order (below).

## My calls

1. **Phase 0 moves code; it does not design anything.** It lifts what already exists and re-points the
   current users, with no visible change. Anything with a new look or new behaviour is built in the phase
   of its first consumer, with that phase's mockups, in a shared location (`components/`, `widgets/`,
   `layouts/` or `lib/`) and with its API written against the later consumers listed below. A family
   folder never exports to another family (existing rule; `pages/deployments` → `pages/resources` stays
   the one deliberate exception).
2. **Markdown becomes a goal, as a converter into the typed-block model.** `lib/markdown` turns Markdown
   into `Prose` blocks whose inline content stays `ReactNode` (the converter emits `Code`, `Link`,
   `strong`, `em`); nothing is injected as HTML. Blog and forum keep typed blocks. Arbitrary HTML (the
   editor's HTML mode, email bodies) renders in a sandboxed `iframe` (`sandbox=""`, `srcdoc`), so no
   sanitiser dependency is needed.
3. **Code highlighting uses the Lezer stack, not shiki** (avoids the 230 kB chunk in known issue D4).
   Only the YAML and JSON parsers are installed today; each further language is a small new dependency,
   listed in the Docs spec.
4. **Nothing calls a network.** LLM chat takes a host `onSend` that returns an async stream; the preview
   supplies a canned streamer. Chat and email "arrive" through the demo reducer and demo clock. The
   storefront stops at cart review: no checkout, payment or address forms.
5. **Library pages never fire toasts.** They keep the current contract (call the host's callback, confirm
   inline). Park's own `Toaster`/`toaster` arrive with the sync; the preview mounts one region in its root
   layout, placed away from the preview-panel trigger, and the demos fire toasts from their handlers.
6. **"Same pages, either shell" families export shell-free page bodies.** The host wraps them in
   `SiteLayout` or `AppShell`. This differs from blog and forum, whose pages render their own layout.
7. **Preview routes:** standalone faces live at `/<family>`, console faces at their own console route
   (for example `/billing`, `/orders`, `/plugins`); the console mount of a shared family lives at
   `/console/<family>` (`/console/docs`, `/console/chat`, `/console/assistant`). Each console family adds
   its own side-nav entry when it lands.
8. **The console Settings demo is preview-only**, composed in the preview like the dashboard, not a
   library page family. Its mockup session can overturn this.
9. **LMS is two phases** (learner pages, then workshop and instructor side) because it is five products
   in one.
10. **New dependencies, chosen at each family's spec after checking current docs:**
    `@codemirror/lang-markdown` and `lang-html` (Editor); a Markdown parser that yields a syntax tree and
    the Lezer language parsers for code blocks (Docs); a keyboard-accessible drag-and-drop library
    (Project management); `@internationalized/date` promoted from transitive to direct (date-picker,
    timeline). Park has no tree-view or steps, so the docs sidebar is composed from `collapsible`.
11. **While one family is being built, the next family's research, mockups and spec are prepared.**
    Mockups live in the gitignored `.superpowers/` folder, so this is the one safe overlap on a single
    checkout.

## Order

| #   | Phase                             | Structure                              | Notes                                              |
| --- | --------------------------------- | -------------------------------------- | -------------------------------------------------- |
| 0.1 | Shared lifts and preview plumbing | none (refactor)                        | No visible change to existing pages                |
| 0.2 | Remaining Park components         | reference pages + console demo         | Family 15 from the list; prerequisite for the rest |
| 1   | About                             | Separate, one layout at `/about`       | Completes `SiteLayout`; first marketing sections   |
| 2   | Contact                           | Separate, two layouts                  | At `/contact/[variant]`; one form in both layouts  |
| 3   | Careers                           | Separate, one layout                   | At `/careers`, `/careers/[job]`; `FileField`       |
| 4   | Pricing                           | public (2–3 layouts) + console billing |                                                    |
| 5   | Docs                              | same pages, either shell               | Brings in Markdown; extends `Prose`                |
| 6   | Editor                            | Dashboard                              | Markdown and HTML, Code / Split / Live             |
| 7   | Storefront                        | public shop + console orders           | Through cart review                                |
| 8   | Marketplace                       | public catalog + console plugins       | First user of the shared thread                    |
| 9   | Support tickets                   | Dashboard                              |                                                    |
| 10  | Project management                | Dashboard                              | Board, issues, sprint timeline                     |
| 11  | Email                             | Dashboard                              |                                                    |
| 12  | Chat                              | same pages, either shell               |                                                    |
| 13  | LLM chat                          | same pages, either shell               |                                                    |
| 14a | LMS: learner pages                | public                                 | Catalog, course, lesson, quiz, progress            |
| 14b | LMS: workshop and instructor      | public workshop + console              |                                                    |

Phase 0.1 comes before the Park sync so the Settings demo is built on the lifted pieces and adds nothing
for a later lift.

## Phase 0.1: shared lifts and preview plumbing

Each lift moves existing code into a shared location and re-points the current users. Existing tests move
with the code; public export names stay. Plan only, no mockups.

| New shared piece                                                                                                                                                                                                                         | Lifted from                                                                                                              | Later consumers       |
| ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ | --------------------- |
| `layouts/site-layout` `SiteLayout`: the common header, nav, `search` and `actions` slots, one-row footer, plus a skip link and a `content="fill"` mode (no footer, viewport height). `BlogLayout` and `ForumLayout` become thin wrappers | `pages/blog/blog-layout.tsx`, `pages/forum/forum-layout.tsx` (about 85% identical)                                       | 1–5, 7, 8, 12–14      |
| `AppShell` `content="fill"` mode (no padding, content height = viewport minus top bar, inner panes scroll)                                                                                                                               | `layouts/app-shell/app-shell.tsx:76` pads and page-scrolls today                                                         | 6, 9–13               |
| `components/link-button` `LinkButton` (`{label, href?, onSelect?}`)                                                                                                                                                                      | eight inline copies (`faq-page.tsx:26`, `blank-page.tsx:28`, `status-action.tsx:13`, `deployments-list-page.tsx:340`, …) | all                   |
| `components/route-tabs` `RouteTabs`                                                                                                                                                                                                      | `access-page.tsx:39-56`, `resource-detail-shell.tsx:81-96`                                                               | 0.2, 4, 8–11, 14      |
| `components/crumbs` `Crumbs` (link crumbs)                                                                                                                                                                                               | `forum/crumbs.tsx`, `resource-detail-shell.tsx:29-50`. The schema browser's crumbs are buttons and stay as they are      | 3, 5, 7–10, 14        |
| `components/detail-shell` `DetailShell` (crumbs, h1 + badge, context, actions, `RouteTabs`); `ResourceDetailShell` composes it                                                                                                           | `pages/resources/resource-detail-shell.tsx`                                                                              | 7–10                  |
| `components/pager` `Pager`, `usePager`                                                                                                                                                                                                   | `forum/pager.tsx`, blog magazine grid, `data-table-pager.tsx`, `data-table-card.tsx`                                     | 3, 7–9                |
| `components/filter-chips` (pressed-button group)                                                                                                                                                                                         | seven copies in blog and forum                                                                                           | 3, 5, 7–10            |
| `components/search-field`, `lib/use-query`, `components/list-status`                                                                                                                                                                     | `forum/search-field.tsx`, `use-query.ts`, `list-status.tsx`, `blog/post-count-status.tsx`                                | 3, 5, 7–12            |
| `components/relative-time`, `lib/relative-time`                                                                                                                                                                                          | `forum/parts.tsx`, `forum/content.ts:120-141`                                                                            | 8–13                  |
| `components/status-badge` one `StatusBadge` + `lib/tone` (tone to colour)                                                                                                                                                                | three `StatusBadge`s (resources, access, forum; known issue T1) and six tone switches                                    | 4, 7–11, 14           |
| `components/user-avatar`                                                                                                                                                                                                                 | `forum/parts.tsx`, hand-built avatars in blog                                                                            | 8–14                  |
| `components/reactions` `ReactionPills`                                                                                                                                                                                                   | `forum/reactions.tsx`                                                                                                    | 12                    |
| `components/prose` `Prose` (rename only; `BlogProse` stays as an export of it)                                                                                                                                                           | `components/blog-prose`                                                                                                  | 1, 3, 5, 6, 8, 13, 14 |
| `components/section-index`                                                                                                                                                                                                               | `console/faq-index.tsx`, `blog/journal-rail/on-this-page.tsx`                                                            | 0.2, 4, 5, 14         |

Deliberately not in Phase 0.1, because they need a design:

- `SiteLayout`'s mobile menu, sticky header and columned footer: Phase 1, with the About mockups.
- `Prose` additions (table, h4, info/success/danger callouts, highlighted code): Phase 5, with the Docs mockups.
- A shared `components/thread` (`Thread`, `Composer`): Phase 8, as a thin core designed for reviews,
  ticket replies and issue comments. The five existing renderers (blog comments, forum reply composer,
  Discussions reply, Boards post, Q&A answer) share too little to unify safely; they adopt the core later
  only where it is a drop-in.

Preview plumbing, same phase:

- `preview-panel.tsx` sections become one data array; the panel-order assertions in `e2e/blog.spec.ts:83`
  and `e2e/forum.spec.ts:141` check membership instead of position, so fifteen new sections do not break
  them.
- `e2e/helpers.ts` holds the `hydrated`, `open` and console-error-guard helpers that each spec re-declares.
- A preview `SiteFrame` (the standalone counterpart of `ConsoleFrame`) with shared mock brand, nav and footer.
- The barrel exports what preview demos need (several shared helpers are internal today).

## Phase 0.2: remaining Park components

- **Sync (21):** accordion, carousel, clipboard, collapsible, color-picker, combobox, date-picker,
  display-value, editable, file-upload, hover-card, image, input-addon, pin-input, popover,
  radio-card-group, rating-group, slider, splitter, toast, toggle-group. Use
  `make park-ui-add COMPONENTS="…"` (`scripts/park-ui/sync.mjs`); synced files are never hand-edited. Add
  ESLint per-file overrides and port transforms only where the sync needs them.
- **Fix while here:** recipes that stack at `dropdown` (1000) sit below `Drawer` (1400): `select` and
  `menu` today, plus the incoming `combobox`, `date-picker` and `color-picker` (known issues H1 and P4;
  `popover` is already above). Make it a port transform in `scripts/park-ui/port.mjs` so later families
  do not set `zIndex` per use.
- **Toasts:** mount Park's `Toaster` once in the preview root layout, away from the panel trigger.
- **Reference pages:** `/components/*` gains sections for the 23 installed-but-unshown components
  (AbsoluteCenter, Avatar, Breadcrumb, Code, Dialog, Drawer, Group, Kbd, Menu, NumberInput, Pagination,
  Progress, RadioGroup, ScrollArea, SegmentGroup, Select, Span, Switch, Table, Tabs, TagsInput, Textarea,
  Tooltip) and the 21 new ones, regrouped into more pages (for example buttons, forms, pickers, overlays,
  navigation, data display, surfaces, typography, layout helpers). Fill the variant gaps on the existing
  pages (Button 2xs/xl/2xl, Badge sizes, Alert variants and statuses, Card, Input, Checkbox, Link, Skeleton).
- **Console demo:** one console screen that uses the new components in context. Proposed: a "Settings"
  screen on the existing `#settings` side-nav placeholder (profile with file-upload and editable,
  appearance with color-picker and slider, security with pin-input, notifications with toggle-group,
  date range with date-picker). Layout decided in this phase's mockup session.
- The smoke test "component pages show every Park component" becomes a check against
  `components/ui/index.ts`, so the pages cannot fall behind again.

## Family briefs

Each brief is the starting scope for that family's spec. Pages, layouts and exact components are settled
in its mockup session.

| #   | Family                    | Pages                                                                                                                                                      | Shared pieces it introduces                                                                                                                                | New Park / deps used                                                      |
| --- | ------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------- |
| 1   | About                     | `/about` (one layout): story, values, stats, team, timeline, CTA                                                                                           | `SiteLayout` mobile menu, sticky header, columned footer; `components/marketing` (Hero, FeatureGrid, StatsBand, LogoCloud, Testimonial, TeamGrid, CtaBand) | image, carousel                                                           |
| 2   | Contact                   | `/contact/[variant]`, two layouts (side by side, self-service first): form (topic, message), hubs, channels, shortcuts, FAQ, failure and sent states       | `RadioCardField` (forms), `FaqAccordion` (marketing); uses `components/forms` and `emailSchema`                                                            | radio-card-group, accordion                                               |
| 3   | Careers                   | `/careers` and `/careers/[job]` (one layout): openings with search and two selects in the address, job page with a summary card, apply form with a CV      | `FileField`; `useFormSend`, `FormFailure`, `FormConfirmation` lifted from Contact's form; `SearchField` size `md` with `clear`, `SelectField` `hideLabel`  | file-upload                                                               |
| 4   | Pricing                   | public `/pricing/[variant]`: plans, monthly/annual, comparison, FAQ. Console `/billing`: current plan, usage, change-plan dialog, payment method, invoices | `lib/money`, `PlanCard`, `ComparisonTable`; reuses `FaqAccordion` (built with Contact)                                                                     | accordion, slider                                                         |
| 5   | Docs                      | `/docs/[...slug]` and `/console/docs/[...slug]`: sidebar tree, article, on-this-page, previous/next, search dialog, version picker, copy-code              | `lib/markdown` (Markdown to `Prose`), `Prose` additions and highlighted code blocks, `NavTree`, `SearchDialog`                                             | collapsible, clipboard, combobox; Markdown parser, Lezer language parsers |
| 6   | Editor                    | `/editor`: Markdown and HTML modes, Code / Split / Live toggle, draggable divider, syntax toolbar, draft and save, counts                                  | `widgets/code-editor` `CodeEditor` (generalised from `YamlEditor`; `YamlEditor` composes it), `SplitPane`, `SandboxedHtml`                                 | splitter, toggle-group; `@codemirror/lang-markdown`, `lang-html`          |
| 7   | Storefront                | public `/shop`, `/shop/c/[category]`, `/shop/p/[slug]`, cart drawer, `/shop/cart`. Console `/orders`, `/orders/[id]`                                       | `CardGrid` + `FilterRail`, `Rating`, `QuantityStepper`, `OrderSummary`, cart reducer pattern                                                               | carousel, rating-group, hover-card                                        |
| 8   | Marketplace               | public `/marketplace`, `/marketplace/[slug]` (readme, versions, permissions, reviews). Console `/plugins`: installed, updates, configure, enable/disable   | `components/thread` (`Thread`, `Composer` core), `InstallButton` states, `VersionList`                                                                     | rating-group, popover                                                     |
| 9   | Support tickets           | `/tickets` (queues, saved views), `/tickets/[id]` (thread, internal notes, properties, SLA), `/tickets/new`                                                | `PriorityBadge`, `AssigneePicker`, attachments, `PropertyList`                                                                                             | combobox, popover, editable, file-upload                                  |
| 10  | Project management        | `/projects/[key]/board`, `/issues`, `/timeline`, `/issues/[id]`                                                                                            | `widgets/board` (drag and drop with a keyboard path), `widgets/timeline` (date axis)                                                                       | date-picker; drag-and-drop library, `@internationalized/date`             |
| 11  | Email                     | `/mail/[folder]`, `/mail/[folder]/[thread]`, compose                                                                                                       | `layouts/pane-shell` (folders, list, reading pane; collapses to one pane on phones)                                                                        | splitter, tags-input                                                      |
| 12  | Chat                      | `/chat/…` and `/console/chat/…`: channels, groups, DMs, thread panel, reactions, images, files, link previews, code                                        | `widgets/message-list`, `MessageComposer`                                                                                                                  | hover-card, popover, file-upload                                          |
| 13  | LLM chat                  | `/assistant` and `/console/assistant`: history, streaming answers, stop and retry, settings (model, endpoint, system prompt, temperature, max tokens)      | streaming `Prose` rendering, `SettingsDialog` pattern                                                                                                      | slider, clipboard                                                         |
| 14a | LMS learner               | `/learn`, `/learn/[course]`, `/learn/[course]/[lesson]` (article, video, quiz), `/learn/progress` (badges, leaderboard)                                    | `VideoPlayer`, `Quiz`, badge and leaderboard widgets                                                                                                       | progress, radio-card-group                                                |
| 14b | LMS workshop + instructor | `/learn/workshop/[id]` (fill mode of `SiteLayout`): instructions beside tabbed terminal and editor, check and next. Console `/courses`: learners, results  | workshop shell (composes `SplitPane`, `CodeEditor`, `Prose`)                                                                                               | splitter                                                                  |

## How each phase runs (same as earlier phases)

1. Read `docs/known-issues.md` and the guides the family touches. Check current docs for any new library
   (`apps/preview/node_modules/next/dist/docs/` for Next; the registry for Park).
2. Mockup session in the browser (direction, then treatment). Mockups are copied to
   `docs/superpowers/specs/assets/`.
3. Spec at `docs/superpowers/specs/YYYY-MM-DD-<family>-design.md` in the forum spec's shape (Intent;
   Goals, non-goals, anti-goals; Constraints; The look; Behaviour; Components and API; Preview; Tests;
   Decisions; Our calls; Left to the builder), then a builder check by a fresh reviewer, then owner approval.
4. Plan at `docs/superpowers/plans/YYYY-MM-DD-<family>.md` in the forum plan's shape (Global Constraints,
   Review Focus, tasks with Files / Interfaces / test-first steps / exact commit).
5. Subagent-driven execution: a fresh implementer and reviewer per task, one commit per task on `main`,
   staged by explicit path, no push. The controller re-runs the check chain before each review.
6. Final review, one fix wave, leftovers into `docs/known-issues.md`.
7. Family guide `docs/<family>-pages.md`, README rows, gallery manifest entry, capture
   (`make gallery ONLY=<family>`), look at the PNGs, commit them.
8. Ask whether to push or keep local.

Family layout follows the existing convention: `packages/ui/src/pages/<family>/` (`types.ts`,
`content.ts`, `schemas.ts`, one file per page, colocated tests, `index.ts`), preview routes under
`apps/preview/src/app/`, a demo under `apps/preview/src/components/<family>/`, mocks in
`apps/preview/src/lib/mock-<family>.ts(x)`, a reducer in a route `layout.tsx` when state must outlive
navigation, a deterministic demo clock, and the "fail" convention for mock handlers.

## Where subagents run in parallel

- Research before each spec (library docs, prior art, code reading): parallel read-only agents.
- The two reviews of each task (against the spec, and code quality).
- Preparing the next family's research, mockups and spec while the current family is being implemented.
- Implementation tasks stay sequential: one checkout, one build, one e2e port.

## Critical files

- `packages/ui/src/index.ts`, `packages/ui/src/components/ui/index.ts`, `packages/ui/panda.config.ts`
- `packages/ui/src/layouts/app-shell/app-shell.tsx`, `packages/ui/src/pages/blog/blog-layout.tsx`,
  `packages/ui/src/pages/forum/forum-layout.tsx`
- `packages/ui/src/components/blog-prose/blog-prose.tsx`, `packages/ui/src/lib/blog-types.ts`
- `packages/ui/src/widgets/yaml-editor/{yaml-editor.tsx,extensions.ts,theme.ts}`
- `packages/ui/src/pages/resources/resource-detail-shell.tsx`,
  `packages/ui/src/pages/forum/{parts,pager,crumbs,search-field,reactions}.tsx`
- `scripts/park-ui/{sync,port}.mjs`, `packages/ui/components.json`, `eslint.config.mjs`
- `apps/preview/src/components/preview-panel.tsx`, `apps/preview/src/components/console/console-frame.tsx`,
  `apps/preview/src/lib/mock-dashboard.ts`, `apps/preview/src/app/components/*`
- `apps/preview/gallery/manifest.ts`, `apps/preview/e2e/{smoke,blog,forum}.spec.ts`
- `docs/known-issues.md`, `docs/development.md`, `README.md`

## Verification

Every task: `pnpm --filter @kemo/ui lib && pnpm test && pnpm typecheck && pnpm lint && pnpm format:check`.

Every phase, before its last commit:

- `pnpm build` then `pnpm test:e2e` (built preview on :3100; the owner's `next dev` on :3000 is never
  stopped; these need the sandbox disabled).
- Phase 0.1 specifically: the existing 183 e2e tests pass unchanged apart from the two panel-order
  assertions, and a gallery re-capture of blog, forum, access and deployments shows no visual change.
- New family: its own `e2e/<family>.spec.ts` (each route 200 with one `h1` and no console errors, no
  horizontal scroll at 375px, unknown ids 404, panel links, the main flows and the "fail" path, dark theme),
  then `make gallery ONLY=<family>` and a look at every PNG in both themes.

## First steps

1. Phase 0.1: write its plan (a refactor: plan only, no mockups) and run it.
2. Phase 0.2: research the 21 components' registry dependencies, then its mockup session (reference page
   grouping and the console Settings demo), spec and plan. Its research and mockups are prepared while
   Phase 0.1 is being built.

## Changes made in the Phase 0.1 plan (they override the text above)

Reading the code for the plan (`docs/superpowers/plans/2026-12-04-shared-lifts.md`) showed that several
"duplicates" are different designs. Merging them would change existing pages, so the plan lifts one and
leaves the rest, and records each leftover in `docs/known-issues.md`.

- **`StatusBadge`:** the three are not one component. The generic one (tone, dot, label) moves to
  `components/status-badge`; the access and forum ones are renamed (`EntityStatusBadge`, `TopicBadges`),
  which clears the name collision in T1. `lib/tone` is dropped: the six tone switches set different
  properties with different defaults.
- **`Pager`:** the forum's pager becomes the shared one. The DataTable pagers and the blog grid's pager
  keep their own size and selected style.
- **`FilterChips`:** replaces the five forum rows. The blog's topic chips stay (an "All" chip, a smaller
  size, and the Journal's own buttons).
- **`section-index`:** only `OnThisPage` is lifted (`components/on-this-page`). `FaqIndex` is a different
  design and stays in `pages/console` until Pricing decides whether it needs it.
- **`SiteLayout`:** gains a `compact` prop for the forum's tighter phone header, so neither layout changes.
- **Starter routes:** `/blank/fill`, `/blank/site` and `/blank/site-fill` are added so the two full-height
  modes and `SiteFrame` have a page to be tested and photographed on.

## Changes made during the Phase 0.1 build (they override the text above)

Phase 0.1 landed on 2026-12-04 and 2026-12-05 (commits `afbfc18..243618d`); the shared pieces are documented
in `docs/shared-pieces.md` and the leftovers in `docs/known-issues.md` (rows L1 to L13).

- **A new rule for every later phase:** a shared piece that passes a recipe variant (`size`, `variant`,
  `colorPalette`) to a Park component passes literal values, or is tracked by that recipe's `jsx` list in
  `packages/ui/panda.config.ts` (as `LinkButton` and `ActionButton` are for the button recipe). The preview
  pre-generates every recipe variant, so nothing else shows the gap; `packages/ui/src/panda-manifest.test.ts`
  reads the built manifest and each new wrapper adds a row to it.
- **Phase 0.2 gains row L13:** `EntityDialog`'s `size` and the form fields' `Input` props are still runtime
  values, so a host without `staticCss` loses those variants. Fix it with the Park work, which already edits
  the Panda config. The research for that phase is in `.superpowers/research/2026-12-04-park-components.md`.
- **Names:** the search hook is `useSearchQuery` (the lifted name `useQuery` would have collided with data
  libraries). The root barrel names what it exports from `lib/` files; `export *` is for component and
  layout folders. `public-exports.test.ts` and `public-types.test.ts` guard the value and type names.
- **`SiteLayout`:** its skip link is the first child inside the header (the console shell's is before the
  header), nav items are keyed by position, and it never pads its content. A page body meant for either
  shell supplies its own gutter under `SiteLayout`; in fill mode the page's root needs `flex="1" minH="0"`.
- **`LinkButton`** takes `target`, `rel` and `download` and no button-only props.
- **Limits left for the consuming family to settle** (known-issues L7 to L9): the reaction pills' closed
  emoji set (Chat), `DetailShell` requiring tabs (tickets, orders, issues), `SearchField`'s fixed widths
  (Careers, Docs).
- **Visual checks compare against a same-day baseline.** The committed gallery PNGs drift from any new
  capture by scattered anti-aliasing pixels, so "no visual change" is proved by capturing the previous commit
  in a scratch copy (`git archive`, `make gallery ONLY=…`) and comparing bytes, not by diffing against the
  committed images.
- **New e2e specs use `guardErrors`, `hydrated` and `open`** from `apps/preview/e2e/helpers.ts`.
- **Two flaky unit tests that predate the phase were fixed** (the data table's indeterminate checkbox, the
  forum composer's tag entry); both raced a state change under load.

## Changes made during the Phase 0.2 build (they override the text above)

Phase 0.2 landed on 2026-12-05 (commits `8721a42..276fd2e`; spec
`docs/superpowers/specs/2026-12-05-park-components-design.md`, plan
`docs/superpowers/plans/2026-12-05-park-components.md`). The 21 components are synced, the nine reference
pages are at `/components/<group>`, and the Settings demo is at `/settings` (guide `docs/settings-demo.md`).
Leftovers are in `docs/known-issues.md` (rows K1 to K24, less the fixed K8, K13 and K14); H1 and L13 are
closed.

- **Park leaves many slots unstyled on purpose** (inputs, triggers, calendar cells, value swatches). Compose
  them with `asChild` onto the library's `Input`, `Button` and `IconButton`; `docs/park-ui.md` ("Composing the
  components") has the rules. A `CloseTrigger` slot is a corner button named "close": a footer action is a
  plain button that closes the overlay. `DatePicker.PresetTrigger` is named by a date sentence: presets are
  plain buttons. Open every overlay in a capture before calling a section done.
- **Three preview-only pieces the library families will need** (K19): `DatePickerCalendar`
  (`apps/preview/src/components/date-picker-calendar.tsx`), the `offOutline` / `offSolid` aria-disabled
  classes and the refocus-after-loading effect. The first library family that needs a date picker (Project
  management, or earlier) lifts the calendar into `packages/ui` in its own plan.
- **Values a host holds:** `parseColor`, `parseDate` and the types `Color` and `DateValue` come from
  `@kemo/ui`. Ark's date picker reads the real clock for "today" and its named presets (K9), so a demo with a
  fixed today passes `min`, `max` and its own preset buttons.
- **Static extraction, again:** a recipe with no synced `jsx` list loses its default name when a wrapper name
  is added, so wrappers are added through `track(set, key, …names)` in `packages/ui/panda.config.ts`. The
  preview no longer pre-generates `colorPalette`: a palette, like any style prop, is written as a literal.
  Reference rows that loop over a recipe's variants still render only because the preview sets
  `staticCss: { recipes: '*' }`; the guide says so.
- **The sync checks its own result.** `checkPortConditions` fails a sync or re-port when a transform's
  leftover text is present or its required text is missing. A new transform adds its entry to `PORT_ABSENT`
  or `PORT_REQUIRED` (K23 lists three entries to tighten).
- **Recipes without a disabled state get one by transform** (`disabledLayer`: slider, rating group, radio
  card group). A disabled `FileUpload` is still undrawn (K22). Empty rating stars are darkened by transform
  (`ratingEmptyStar`: `gray.8` in place of Park's faint surface tone; owner's decision, 2026-12-05).
- **Layering:** select, menu, combobox and the pickers open above a drawer or dialog. A picker inside a
  popover inside a modal still opens under the popover (K16).
- **Toasts:** one `Toaster` in the preview's root layout; demos call `notify` and `notifyTask` from
  `apps/preview/src/lib/notify.ts` (closable, five seconds; `notifyTask` rethrows, so the caller catches).
  Library pages still never fire toasts. Toasts and the preview panel's trigger share the bottom-end corner,
  and the trigger covers that corner of every modal (K1, K2): align a drawer or dialog footer to the start,
  or hide the trigger while a modal is open (not scheduled).
- **The outcome-function pattern** from the Settings demo is the model for a demo action that can be refused:
  one pure function decides the result, the reducer and the tab both call it, and the tab reads the draft
  when the mock wait ends, not when the button was clicked (`useCardSave`).
- **Tests:** any `console.error` fails a library test (shared setup; K24 lists its gaps). An e2e that depends
  on a mock delay uses Playwright's clock (`install`, `pauseAt`, `runFor`, `resume`) instead of racing it.
  The gallery's component shots come from `apps/preview/src/lib/component-groups.ts`, which also drives the
  tabs, the panel links and the registry test, so a new Park component fails a test until it has a section.
- **Gallery filter:** `GALLERY_ONLY=settings` also selects the Access family's `settings` shot; address the
  Settings family's shots as `settings/<id>`.
- **Settings departures from the approved playback** (K20): Accent is a trigger that opens a popover with
  the swatches and hex field (the owner kept it as built, 2026-12-05), and date inputs show Ark's locale
  format.

## Changes made during the Phase 1 build (they override the text above)

Phase 1 (About) landed on 2026-12-06 and 2026-12-07 (commits `83b175d..c427e64`, then this section; spec
`docs/superpowers/specs/2026-12-06-about-page-design.md`, plan
`docs/superpowers/plans/2026-12-06-about-page.md`). The page is at `/about`, its guide is
`docs/about-page.md`, and the leftovers are known-issues rows M1 to M15 (M5, M6, M8 and M12 were fixed).

- **About has one layout** (the owner's choice from four mockups), so its route is `/about`, not
  `/about/[variant]`. Contact, Careers and public Pricing still get their own mockup sessions and may keep
  two or three.
- **`SiteLayout` is now the whole public chrome**, all by opt-in props (the blog and forum pass none and
  are pixel-identical at desktop width): a phone menu drawer for any layout with nav links (`menuActions`
  for its foot, `actionsFrom="md"` to move the bar's actions into it); `header="sticky"` and
  `header="overlay"`; `contained` (the bar and footer rows centred at 72rem, the marketing sections'
  width); a columned footer (`footerNav`, `tagline`, `legal`, `footerTone="dark"`). A site passes one
  `SiteChrome` object to every page; the preview's is `apps/preview/src/lib/site-chrome.tsx`.
- **The overlay bar's rule:** clear while the end of a night `Hero`'s content is below the bar, solid
  otherwise. The `Hero` carries the marker (`SiteHeroEnd`); a plain hero carries none and gets the solid
  bar. The bar is not pinned until script has measured it, so nothing light ever sits under white text. A
  logo used with the overlay bar must draw in the current text colour.
- **Night surfaces are one module** (`packages/ui/src/lib/night.ts`): forced dark, the Nightfall gradient
  and a light outline border for outline buttons, guarded by a tripwire test in `theme.test.ts`. A child
  with its own `colorPalette` does not get the border (M7).
- **A pinned bar pads the document** (`scroll-padding-top` through the theme's `globalCss`), so hash
  targets, scripted scrolls and keyboard focus land below it. Forms on Contact and Careers rely on this.
- **The marketing sections** (`components/marketing`: `MarketingSection`, `SectionHeading`, `Hero`,
  `StatsBand`, `LogoCloud`, `MediaSplit`, `FeatureGrid`, `MediaCarousel`, `TeamGrid`, `Testimonial`,
  `Timeline`, `CtaBand`) take content as props and action buttons as nodes; none takes an href. `Hero`
  takes `overlap` when a `StatsBand overlap` follows; `CtaBand`'s actions are passed secondary first and
  it stacks the primary on top on phones; `TeamGrid` shows everyone unless `trim` is set. Internal and
  not exported: `Eyebrow`, the section title, `CoverFigure` (export it when a second family needs a
  captioned cover).
- **The preview's nav and footer list only pages that exist.** Each family adds its own entries when it
  lands. About's "See open roles" and "Contact us" point at `/careers` and `/contact`, which 404 until
  those phases; prefetch is off for the two through a `SiteLink` wrapper, and both the wrapper and row M1
  go when the second of them lands.
- **The preview panel's trigger hides while a modal is open** (K2 closed), and `BrandMark` has a `current`
  tone for the site chrome.
- **The gallery takes phone and viewport-only shots** (`viewport`, `fullPage` on a shot).
- **Eyebrow labels and text wordmarks are `fg.muted`** (about 5.8:1 on the light canvas), darker than the
  approved mockup's greys (about 3.7:1 and 1.9:1): the owner's decision on 2026-12-07. Small text in later
  families' mockups follows the same floor, whatever a mockup's grey.
- **Lessons for every later phase:**
  - A two-value string in a Panda spacing prop (`gap="4 3"`, `paddingBlock: '5 0'`) is emitted as unitless
    numbers. Use the longhand props.
  - Show or hide by position with hide-only range conditions (`mdDown`, `lgDown`); a re-show at a wider
    breakpoint collides with other position rules of equal specificity.
  - Park's drawer `header` and `footer` slots carry `flex: 0`, so a height on them needs `flex: 'none'`.
    Style Park slot components with `css()` classes (utilities beat recipes); they carry `data-slot`
    attributes, which make stable e2e locators.
  - With a modal open, everything behind it is out of the accessibility tree: locate it by CSS or test
    id, or measure it first. Playwright treats an `aria-disabled` button as disabled: `toBeDisabled()`
    passes and a plain `click()` times out.
  - A control that turns itself off while focused uses `aria-disabled` and refuses the action; the native
    `disabled` attribute drops focus to the page.
  - A component cannot be judged from its unit tests: the first task that renders it on a page compares it
    with the mockup at three widths and both themes, and that task should come as early as the plan allows.
    Next prefetches links to routes that do not exist and logs a 404 for each.
  - A responsive count that script must know (slides per page) is laid out with CSS first and told to the
    library after mount, with the server render equal to the desktop state.
  - `make pages-e2e` leaves the export build in `.next`; run `pnpm build` before the next e2e or gallery
    run. The owner's `pnpm dev` runs a Panda watcher that can merge stale atoms into
    `packages/ui/dist/panda/buildinfo.json`; `pnpm --filter @kemo/ui lib` writes a clean one.
  - Implementers skipped the failing-test-first step in three tasks; the reviews then found the cases their
    tests missed. Dispatches now say to keep the failing output, and reviewers judge each test by whether
    it would fail if its requirement broke.

## Changes made during the Phase 2 build (they override the text above)

Phase 2 (Contact) landed on 2026-12-07 and 2026-12-08 (commits `268cdd9..70ebdb3`, then this section; spec
`docs/superpowers/specs/2026-12-07-contact-page-design.md`, plan
`docs/superpowers/plans/2026-12-07-contact-page.md`). The page is at `/contact/[variant]`, its guide is
`docs/contact-page.md`, and the leftovers are known-issues rows N1 to N12, T9 and T10.

- **Contact has two layouts** (the owner's choice from three mockups): `side-by-side` (the form beside the
  channels and hubs, the topic as radio cards) and `self-service` (shortcut cards and an FAQ first, the
  topic as a select). Both use one `ContactForm`.
- **Two shared pieces arrived early.** `RadioCardField` (`components/forms`) is the form field on Park's
  radio-card-group. `FaqAccordion` (`components/marketing`) was planned for Pricing and was built here;
  Pricing reuses it.
- **The contact form keeps two things private that the next form should lift.** Its send helper (a
  synchronous one-send guard, the host's sentence as the failure text, a sent state) stands beside the
  shared `useFormSubmit`, and its failure alert (a focused `role="group"` named by its message, not
  `role="alert"`) stands beside the shared `FormAlert`. The shared pair could not give the form its own
  failure sentence, a confirmation, or a fresh focus target when the same failure repeats. The Careers
  apply form needs the same three things: lift both into `components/forms` there (N7), and try the
  focused-group alert in a real screen reader before copying it (N12).
- **A form on a page with a pinned bar:** failure moves focus to the alert, success moves it to the
  confirmation's heading, "Send another" moves it to the first field, and each lands below the bar
  (`scroll-padding-top` from Phase 1). The form is a named landmark (`aria-label` or `aria-labelledby`);
  only the confirmation's sentences are a `role="status"` region, because focus already announces the
  heading.
- **A host keys the page on what it reads from the URL.** `defaultTopic` is read once, when the form
  mounts. The preview reads `?topic=` with `useSearchParams` inside `Suspense` and keys the page on it, so
  the static export works; a real host reads `searchParams` on the server.
- **A nav item in the preview's site chrome is current on its own path and on paths under it** (`/contact`
  on `/contact/self-service`). `/careers` is the last route the chrome links to that does not exist; the
  `SiteLink` wrapper and row M1 go when Careers lands.
- **Field error text and invalid borders are `red.11` in the light theme** (5.1:1; `red.9` was 3.9:1),
  system-wide, with a contrast test in `theme.test.ts`. Dark keeps `red.9` (4.8:1 on `gray.1`; it would
  fall below 4.5:1 on a raised dark surface).
- **Public names are family-prefixed** (`CONTACT_MESSAGE_MAX`, not `MESSAGE_MAX`): the guard tests never
  drop a name once it is pushed, so a generic one is renamed before the phase closes.
- **Lessons for every later phase:**
  - Zag names a radio card by its item text alone; a description must be tied by hand
    (`aria-describedby` on the hidden input). A helper under a radio group is read once, on entry: a
    message that changes with the choice needs a live region.
  - A grid item that spans several `auto` rows spreads its extra height across them; make the last
    spanned row `1fr`. A responsive alignment meant for one breakpoint must be written as a responsive
    value, not as one unconditional prop. Neither shows in jsdom: pin layout rules with geometry
    assertions in the e2e suite, not with generated class names.
  - A test of "sends once" that only counts confirmations passes with the guard removed; count the sends.
    A test of "lands below the bar" passes when the browser centres an off-screen element by itself;
    start with the element under the bar.
  - A guide's advice to "throw or reject" needs the host's real traps beside it: `fetch` resolves on a
    500, and a production build replaces a thrown server error's message.
  - The gallery's November shots no longer re-capture byte-identical (T10). The proof that a phase changed
    no existing page is a comparison with a same-day capture of the pre-phase commit.
  - The preview's typecheck reads the route types of the last build; run `pnpm build` after
    `make pages-e2e` (T9).
  - A subagent that starts a long suite in the background and hands back early leaves the port busy; the
    controller waits for it before running anything on the same port.

## Changes made during the Phase 3 build (they override the text above)

Phase 3 (Careers) landed on 2026-12-08 and 2026-12-09 (commits `3a9dfc9..5c381eb`, then this section; spec
`docs/superpowers/specs/2026-12-08-careers-pages-design.md`, plan
`docs/superpowers/plans/2026-12-08-careers-pages.md`). The pages are at `/careers` and `/careers/[job]`,
the guide is `docs/careers-pages.md`, and the leftovers are known-issues rows C1 to C23.

- **Careers has one layout** (the owner's choice: the "culture first" page with the job board's filter
  row), so its routes have no variant segment. The apply form sits at the foot of the job page.
- **A public form's send is shared.** `useFormSend` (one send at a time, the host's own failure sentence, a
  callback when it has sent), `FormFailure` (the focused alert) and `FormConfirmation` (the focused
  confirmation, with a heading level) live in `components/forms`; Contact and Careers both use them.
  `useFormSubmit` and `FormAlert` stay for dialogs and short forms. A real screen-reader pass on the
  focused alert is still owed (N12), now for two forms.
- **`FileField` is the file upload as a form field**, over Park's `FileUpload`: `value: File[]`,
  `maxFiles` (1 by default, with a "Replace" control), refusals announced and never replacing a chosen
  file, a drop anywhere on the field handled. Later families that take several files use it as it is.
- **A field is never drawn invalid before its form says so.** The theme's `invalid` condition no longer
  includes `:user-invalid` (a port transform, guarded on every sync), because a required or email field
  turned red on blur with no message, on every form in the system. The invalid look comes from
  `data-invalid` / `aria-invalid` only. The announcement half remains for email fields (C14).
- **A list page's filters can be controlled from the address.** `CareersPage` takes `filters` and reports
  through `onFiltersChange`; the preview reads them with `useSearchParams` and writes them with
  `history.replaceState`. `useSearchQuery` tells a host's echo of its own commit from an outside change
  (a queue of commits the host has not caught up with), so a late echo never rewrites what is being typed
  and a step back to an earlier search is followed. A host must pass back exactly what it was given.
- **`SearchField` has a third size** (`md`: fills its row, a magnifier, an optional clear button) and the
  select fields can hide their label; both are what a filter row of three controls needs.
- **The preview's site chrome links only to pages that exist, and all of them now do.** The `SiteLink`
  wrapper, the unbuilt set and row M1 are gone. About's and Careers' numbers agree (38 people, eight roles).
- **Back works after an in-page link, in the preview.** A plain `<a href="#…">` makes a history entry
  that Next's router ignores, so Back onto it changed the address and left the other page on screen
  (live on About since Phase 1). The preview's root layout hands Next each such entry
  (`InPageLinkHistory`). The library's in-page links stay plain anchors, and a Next host needs the same
  (the guides' Limits; the hand-over's own limits are C23).
- **The filters' labels sit above their controls.** On 2026-12-09 the owner replaced the approved playback's
  count row and hidden labels with visible labels above the three filter controls, the count being the search
  box's label line (with "Clear filters" at its end), after first trying the labels below the controls.
- **Lessons for every later phase:**
  - Check a behaviour in a real browser before choosing its fix. Stripping the native `required` attribute
    looked like the fix for the early red border until a browser showed `type="email"` did the same; the
    cause was one line of the theme.
  - react-hook-form focuses the first error in registration order, and a `Controller` registers after the
    fields registered in its parent's render. Register in screen order.
  - A browser `type="url"` or `type="email"` input reports its own format failure to assistive technology
    even in a `noValidate` form. A field that accepts looser input than the browser's rule is a text input
    with an `inputMode`.
  - A controlled input fed from a router must tell its own echo from an outside change, and must forget an
    echo once it has arrived. Test the late echo and the step back, with a typing helper that appends.
  - Chromium clears focus on a hash navigation: move focus one animation frame after the click, not in the
    handler. jsdom does neither.
  - A scripted drop on a Zag drop zone carries no file in Chromium; tests give files through the input or
    the file chooser.
  - A unit test cannot see sticky positioning, equal heights, or which of two controls is page-wide: pin
    them with geometry in the e2e suite, at a viewport that is not within a few pixels of a layout change.
  - A "lands below the bar" test must start with the target hidden, and assert that it does; a test that
    starts with the target off screen passes on the browser's own centring.
  - When a mockup's copy states a number another page already states, check the other page first.
  - The focused-test command is `pnpm --filter @kemo/ui exec vitest run <name>`; `test -- <name>` runs the
    whole suite. user-event hangs under Vitest's fake timers: use `fireEvent` there.
