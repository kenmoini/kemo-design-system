# Shared Lifts and Preview Plumbing Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Move the reusable pieces that live inside page families into shared locations, give the two shells a full-height mode, and make the preview's panel and e2e helpers data-driven, with no visible change to any existing page.

**Architecture:** Each task moves one piece (code and tests) to `packages/ui/src/{components,layouts,lib}/`, removes family vocabulary from its props, re-points the current users and exports it from the root barrel. Where two existing pieces look different, the plan lifts one and leaves the other; nothing is merged if the merge would change a pixel. The last tasks add the full-height shell modes, the preview's `SiteFrame`, starter routes that exercise them, and the guide.

**Tech Stack:** React 19, Next.js 16 App Router, Panda CSS 2.5, Ark UI 5.40 / Park UI, Vitest + Testing Library (jsdom), Playwright.

**Spec:** `docs/superpowers/specs/2026-12-04-example-families-roadmap.md` (Phase 0.1, including "Changes made in the Phase 0.1 plan").

## Global Constraints

- Inside `packages/ui/src/**`, styled-system imports are relative and Park components come from `components/ui`; never `~/` or bare `styled-system/`. Tokens only; no raw colour values.
- Synced Park files (`src/components/ui/**` except `password-input.tsx`, `src/theme/recipes/**`, `src/theme/colors/**`, `global-css.ts`, `conditions.ts`, `text-styles.ts`) are never hand-edited.
- No new dependencies.
- **No visible change.** A moved component renders the same DOM and classes for its existing users, apart from what a task names. Do not "improve" a piece while moving it.
- **Panda extraction:** static style props only. A variant (`size`, `wrap`, `compact`, `content`) is a `cva` or a conditional between literal values; never a style object spread into JSX.
- **Shared modules never import from `pages/**`.** A family keeps a thin wrapper under its old file name only where a task says so.
- **Public names stay.** A name that moves out of a family barrel is exported from its new module and removed from the family barrel in the same commit. Each new module has an `index.ts`; `packages/ui/src/index.ts` gains one `export * from './…'` line per module, kept in the existing grouping (components, layouts, lib). Task 1's export guard must stay green.
- Tests move with the code they test (`git mv`), and keep passing with only their import paths changed unless a task says otherwise.
- `'use client'` stays on every file that uses hooks.
- Exactly one `h1` per page. A control whose callback is absent is not rendered.
- **Check chain before every commit:** `pnpm --filter @kemo/ui lib && pnpm test && pnpm typecheck && pnpm lint && pnpm format:check`.
- **E2E:** Tasks 10–13 also run `pnpm build && pnpm test:e2e` (built preview on :3100, sandbox disabled). The controller runs the same after Tasks 5 and 9. The owner's `next dev` on :3000 is never stopped.
- Stage by explicit path only (`git add <paths>`); never `git add -A`. One commit per task on `main`; do not push.

## Review Focus

1. **A public name disappears or collides in the root barrel** when it moves between barrels. Pinned by Task 1's export guard, which every later task must keep green.
2. **The skip link becomes the first Tab stop on blog and forum pages.** A test that tabs from the top of the page (`apps/preview/e2e/blog.spec.ts:297`) must still reach its target; `#main` must exist exactly once per page. Pinned in Task 10.
3. **A route tab strip whose `activeTab` is not in `tabs`** (an unknown tab segment) must still render the strip and the content, with no tab selected. Pinned in Task 2.
4. **An action with neither `href` nor `onSelect`** renders an inert button, not a link to `undefined`. Pinned in Task 1.
5. **A crumb without an `href` that is not the last item** renders as plain text, not a link. Pinned in Task 3.
6. **A full-height shell must not scroll the document.** Pinned by the e2e check in Task 12 (`scrollHeight === clientHeight` on `/blank/fill` and `/blank/site-fill` at 1440×900 and 375×812).

---

### Task 1: Export guard, `LinkButton` and `ActionButton`

**Files:**

- Create: `packages/ui/src/public-exports.test.ts`
- Create: `packages/ui/src/components/link-button/{link-button.tsx,link-button.test.tsx,index.ts}`
- Modify: `packages/ui/src/pages/console/{faq-page.tsx,blank-page.tsx}`, `packages/ui/src/pages/status/status-action.tsx`, `packages/ui/src/pages/deployments/{deployments-list-page.tsx,deployment-detail-page.tsx}`, `packages/ui/src/index.ts`

**Interfaces:**

- Produces:
  - `LinkButtonProps = Omit<ButtonProps, 'asChild'> & { href: string; linkComponent?: LinkComponent }`
  - `LinkButton(props)`: `<Button asChild {...rest}><HostLink as={linkComponent} href={href}>{children}</HostLink></Button>`. A bare `<a>` without a host link (Park's `Link` would override the button's classes).
  - `ButtonAction = { label: string; href?: string; onSelect?: () => void }`
  - `ActionButtonProps = Omit<ButtonProps, 'asChild' | 'children' | 'onClick'> & { action: ButtonAction; linkComponent?: LinkComponent }`
  - `ActionButton(props)`: a `LinkButton` when `action.href !== undefined`, otherwise `<Button type="button" onClick={action.onSelect}>`.

- [ ] **Step 1: Write the export guard.** `public-exports.test.ts` imports `* as ui from './index'` and asserts `Object.keys(ui)` contains every name in a literal sorted array `PUBLIC`. Generate the array from the current barrel before changing anything (run the test once with a `console.log(JSON.stringify(Object.keys(ui).sort()))`, paste the output, remove the log). It is `arrayContaining`: later tasks add names, none may vanish.
- [ ] **Step 2: Run** `pnpm --filter @kemo/ui exec vitest run src/public-exports.test.ts` — Expected: PASS.
- [ ] **Step 3: Write the failing tests** in `link-button.test.tsx`: `LinkButton href="/x"` renders a link named by its children with `href="/x"` and no nested `button`; with `linkComponent` the host component receives `href`; `variant="outline"` reaches the anchor's class list; `ActionButton action={{ label: 'Go', href: '/x' }}` renders a link; `action={{ label: 'Go', onSelect }}` renders a button that calls `onSelect` once on click; `action={{ label: 'Go' }}` renders a button with no `href` attribute anywhere.
- [ ] **Step 4: Run** `pnpm --filter @kemo/ui exec vitest run src/components/link-button` — Expected: FAIL (module not found).
- [ ] **Step 5: Implement** the two components and `index.ts`; add `export * from './components/link-button'` to the root barrel and the four new names to `PUBLIC`.
- [ ] **Step 6: Re-point** the inline copies: `faq-page.tsx:26-38` and `blank-page.tsx:28-41` (`ActionButton`, keeping `variant="outline"` and `variant="solid"`), `status-action.tsx` (`ActionButton` with its computed `variant`), `deployments-list-page.tsx:340-347` and `deployment-detail-page.tsx:122-128` (`LinkButton`).
- [ ] **Step 7: Run** the check chain — Expected: PASS, with the existing page tests untouched.
- [ ] **Step 8: Commit** — `git add packages/ui/src/public-exports.test.ts packages/ui/src/components/link-button packages/ui/src/pages/console packages/ui/src/pages/status/status-action.tsx packages/ui/src/pages/deployments packages/ui/src/index.ts && git commit -m "refactor(ui): shared LinkButton and ActionButton replace five inline link-buttons"`

### Task 2: `RouteTabs`

**Files:**

- Create: `packages/ui/src/components/route-tabs/{route-tabs.tsx,route-tabs.test.tsx,index.ts}`
- Modify: `packages/ui/src/pages/access/access-page.tsx:39-56`, `packages/ui/src/pages/resources/resource-detail-shell.tsx:83-97`, `packages/ui/src/index.ts`, `packages/ui/src/public-exports.test.ts`

**Interfaces:**

- Consumes: `TabStripScroller` (`components/tab-strip-scroller`, unchanged), `HostLink`.
- Produces:
  - `RouteTab<Id extends string = string> = { id: Id; label: string }`
  - `RouteTabsProps<Id extends string = string> = { tabs: readonly RouteTab<Id>[]; activeTab: Id; tabHref: (id: Id) => string; linkComponent?: LinkComponent; children: ReactNode }`
  - `RouteTabs<Id>(props)`: the existing block verbatim (`Tabs.Root value activationMode="manual" gap="6"`, `TabStripScroller`, `Tabs.List w="max-content" minW="full"`, one `Tabs.Trigger asChild whiteSpace="nowrap"` link per tab, `Tabs.Indicator`, `Tabs.Content value={activeTab}`).

- [ ] **Step 1: Write the failing tests**: three tabs render three `tab` roles that are links with `tabHref(id)`; the active tab has `aria-selected="true"`; `children` render inside the tab panel; with `linkComponent` each tab goes through it; `activeTab="missing"` renders the three tabs with none selected and still shows `children`.
- [ ] **Step 2: Run** `pnpm --filter @kemo/ui exec vitest run src/components/route-tabs` — Expected: FAIL.
- [ ] **Step 3: Implement**, then replace both inline blocks with `<RouteTabs>`; export and add the names to `PUBLIC`.
- [ ] **Step 4: Run** `pnpm --filter @kemo/ui exec vitest run src/components/route-tabs src/pages/access src/pages/resources src/pages/deployments` — Expected: PASS.
- [ ] **Step 5: Commit** — `git add packages/ui/src/components/route-tabs packages/ui/src/pages/access/access-page.tsx packages/ui/src/pages/resources/resource-detail-shell.tsx packages/ui/src/index.ts packages/ui/src/public-exports.test.ts && git commit -m "refactor(ui): shared RouteTabs for the access and resource tab strips"`

### Task 3: `Crumbs`

**Files:**

- Move: `packages/ui/src/pages/forum/crumbs.tsx` → `packages/ui/src/components/crumbs/crumbs.tsx`; `crumbs.test.tsx` with it
- Create: `packages/ui/src/components/crumbs/index.ts`
- Modify: the five forum files that import `./crumbs` or `../crumbs`, `packages/ui/src/pages/resources/resource-detail-shell.tsx:30-51`, `packages/ui/src/index.ts`, `packages/ui/src/public-exports.test.ts`

**Interfaces:**

- Produces: `CrumbsProps = { items: { label: string; href?: string }[]; linkComponent?: LinkComponent; currentIsLast?: boolean; wrap?: boolean }`, `Crumbs(props)`. `wrap` (default `false`) sets `flexWrap="wrap"` on `Breadcrumb.List`. Everything else as the forum's component today, including `aria-label="Breadcrumb"`.
- The schema browser's crumbs (`widgets/schema-browser/schema-browser.tsx:248`) are buttons and are not touched.

- [ ] **Step 1: Move** the file and its test with `git mv`; fix the imports.
- [ ] **Step 2: Add the failing tests**: `wrap` puts the wrap class on the list and its absence does not; a middle item without `href` renders as text with no link and no `aria-current`.
- [ ] **Step 3: Run** `pnpm --filter @kemo/ui exec vitest run src/components/crumbs` — Expected: FAIL on the `wrap` test only.
- [ ] **Step 4: Implement** `wrap`; replace the resource shell's inline breadcrumb with `<Crumbs items={breadcrumb} linkComponent={linkComponent} wrap />`; export and add to `PUBLIC`.
- [ ] **Step 5: Run** `pnpm --filter @kemo/ui exec vitest run src/components/crumbs src/pages/forum src/pages/resources src/pages/deployments` — Expected: PASS. If a resource test queried the breadcrumb `nav` without a name, it still matches; do not weaken a test, report it instead.
- [ ] **Step 6: Commit** — `git add packages/ui/src/components/crumbs packages/ui/src/pages/forum packages/ui/src/pages/resources/resource-detail-shell.tsx packages/ui/src/index.ts packages/ui/src/public-exports.test.ts && git commit -m "refactor(ui): Crumbs moves to components and the resource shell uses it"`

### Task 4: One `StatusBadge`

**Files:**

- Move: `packages/ui/src/pages/resources/status-badge.tsx` → `packages/ui/src/components/status-badge/status-badge.tsx`
- Create: `packages/ui/src/components/status-badge/{status-badge.test.tsx,index.ts}`
- Modify: `packages/ui/src/pages/resources/{index.ts,types.ts,resource-detail-shell.tsx}`, `packages/ui/src/pages/deployments/cells.tsx`, `packages/ui/src/pages/access/cells.tsx` and its users, `packages/ui/src/pages/forum/parts.tsx` and its users, `packages/ui/src/index.ts`, `docs/known-issues.md` (row T1)

**Interfaces:**

- Produces: `StatusBadgeProps = { tone: 'good' | 'warning' | 'critical' | 'off'; label: string }`, `StatusBadge(props)` (unchanged rendering: subtle badge, dot, label). `ResourceStatusBadge` in `pages/resources/types.ts` becomes `type ResourceStatusBadge = StatusBadgeProps`.
- Renames (internal, no export): access `StatusBadge` → `EntityStatusBadge`; forum `StatusBadge` → `TopicBadges`. Neither changes what it renders.
- `StatusBadge` and `StatusBadgeProps` leave `pages/resources/index.ts` and are exported from `components/status-badge`; the public names are unchanged.

- [ ] **Step 1: Write the test** (none exists for the badge alone): each tone renders the label and one `aria-hidden` dot; `tone="off"` carries the gray palette class and `tone="critical"` the red one.
- [ ] **Step 2: Move, rename and re-point.** Update T1 in `docs/known-issues.md`: delete the clause about the generic name colliding with two internal ones; the rest of the row stays.
- [ ] **Step 3: Run** the check chain — Expected: PASS; `rg "StatusBadge" packages/ui/src/pages/access packages/ui/src/pages/forum` finds only `EntityStatusBadge` and none respectively.
- [ ] **Step 4: Commit** — `git add packages/ui/src/components/status-badge packages/ui/src/pages/resources packages/ui/src/pages/deployments/cells.tsx packages/ui/src/pages/access packages/ui/src/pages/forum packages/ui/src/index.ts docs/known-issues.md && git commit -m "refactor(ui): one shared StatusBadge; the access and forum badges take their own names"`

### Task 5: `DetailShell`

**Files:**

- Create: `packages/ui/src/components/detail-shell/{detail-shell.tsx,detail-shell.test.tsx,index.ts}`
- Modify: `packages/ui/src/pages/resources/resource-detail-shell.tsx`, `packages/ui/src/index.ts`, `packages/ui/src/public-exports.test.ts`

**Interfaces:**

- Consumes: `Crumbs` (Task 3), `RouteTabs`, `RouteTab` (Task 2), `StatusBadge` (Task 4).
- Produces: `DetailShellProps<Id extends string = string> = { breadcrumb: { label: string; href?: string }[]; title: string; badge?: ReactNode; context?: ReactNode; actions?: ReactNode; tabs: readonly RouteTab<Id>[]; activeTab: Id; tabHref: (id: Id) => string; linkComponent?: LinkComponent; children: ReactNode }`, `DetailShell<Id>(props)`: the resource shell's markup with `name` → `title` and the status badge → `badge` (the space before the badge is kept, so it stays a separate word in the heading's accessible name).
- `ResourceDetailShell` becomes `<DetailShell title={name} badge={status ? <StatusBadge {...status} /> : undefined} … />`; its props and docs are unchanged.

- [ ] **Step 1: Write the failing tests**: one `h1` whose accessible name is `"checkout-api Available"` given `title="checkout-api"` and a badge labelled `Available`; without `badge` the name is `"checkout-api"`; `context` and `actions` render; the breadcrumb's last item has `aria-current="page"`; the tab strip and `children` render.
- [ ] **Step 2: Run** `pnpm --filter @kemo/ui exec vitest run src/components/detail-shell` — Expected: FAIL.
- [ ] **Step 3: Implement** and reduce `ResourceDetailShell` to the composition; export and add to `PUBLIC`.
- [ ] **Step 4: Run** the check chain — Expected: PASS with `resource-detail-shell.test.tsx` unchanged.
- [ ] **Step 5: Commit** — `git add packages/ui/src/components/detail-shell packages/ui/src/pages/resources/resource-detail-shell.tsx packages/ui/src/index.ts packages/ui/src/public-exports.test.ts && git commit -m "refactor(ui): a kind-free DetailShell under ResourceDetailShell"`

### Task 6: List machinery (`Pager`, `useQuery`, `SearchField`, `ListStatus`, `formatCount`)

**Files:**

- Move: `pages/forum/pager.tsx` (+ test) → `components/pager/`; `pages/forum/use-query.ts` (+ test) → `lib/use-query.ts`
- Create: `components/search-field/{search-field.tsx,search-field.test.tsx,index.ts}`, `components/list-status/{list-status.tsx,list-status.test.tsx,index.ts}`, `components/pager/index.ts`, `lib/format-count.ts`
- Modify: `pages/forum/{search-field.tsx,list-status.tsx,content.ts,index.ts}` and the forum files importing the moved modules, `packages/ui/src/index.ts`, `packages/ui/src/public-exports.test.ts` (all paths under `packages/ui/src/`)

**Interfaces:**

- Produces:
  - `Pager`, `PagerProps`, `usePager` — unchanged.
  - `useQuery`, `UseQueryOptions` — unchanged.
  - `SearchBinding` — unchanged. `SearchFieldProps = { binding: SearchBinding; placeholder: string; size?: 'sm' | 'lg'; label?: string }`; the accessible name is `label ?? placeholder`.
  - `ListStatusProps = { count: number | null; noun: string; singular?: string; empty?: string }`: text is `''` for `null`, `empty ?? \`No ${noun} yet\``for`0`, otherwise `` `${formatCount(count)} ${count === 1 ? (singular ?? noun.slice(0, -1)) : noun}` ``.
  - `formatCount(n: number): string` in `lib/format-count.ts` (moved from `pages/forum/content.ts`, which imports it back for its own use). It leaves the forum barrel and is exported from the root through `lib`.
- Forum wrappers stay under their file names so no forum page changes: `pages/forum/search-field.tsx` exports `SearchField({ variant, binding, size, label })` rendering the shared one with `placeholder={vocabulary[variant].searchPlaceholder}` and re-exports `SearchBinding`; `pages/forum/list-status.tsx` exports `ListStatus({ count, noun })` passing `empty="No results"` when `noun === 'results'`.
- Not unified, by design: the DataTable pagers and the blog magazine grid's pager (different size and selected style).

- [ ] **Step 1: Move** pager and use-query with their tests; fix imports.
- [ ] **Step 2: Write the failing tests** for the two new components: `SearchField placeholder="Search jobs"` renders a `search` landmark and a searchbox both named "Search jobs"; `label` overrides both names; typing calls `binding.onChange`; submit calls `binding.onSubmit` once and the page does not navigate; `size="lg"` adds a "Search" submit button. `ListStatus`: `null` → empty text; `0` with `noun="jobs"` → "No jobs yet"; `0` with `empty="No results"` → "No results"; `1` → "1 job"; `1` with `noun="people" singular="person"` → "1 person"; `1234` → "1,234 jobs"; the element is `role="status"` and present in every case.
- [ ] **Step 3: Run** `pnpm --filter @kemo/ui exec vitest run src/components/search-field src/components/list-status` — Expected: FAIL.
- [ ] **Step 4: Implement**; reduce the forum files to the wrappers; move `formatCount`; export and update `PUBLIC` (`formatCount` stays in the list).
- [ ] **Step 5: Run** the check chain — Expected: PASS with the forum tests unchanged.
- [ ] **Step 6: Commit** — `git add packages/ui/src/components/pager packages/ui/src/components/search-field packages/ui/src/components/list-status packages/ui/src/lib/use-query.ts packages/ui/src/lib/use-query.test.tsx packages/ui/src/lib/format-count.ts packages/ui/src/pages/forum packages/ui/src/index.ts packages/ui/src/public-exports.test.ts && git commit -m "refactor(ui): pager, query hook, search field and list status move out of the forum"`

### Task 7: `FilterChips`

**Files:**

- Create: `packages/ui/src/components/filter-chips/{filter-chips.tsx,filter-chips.test.tsx,index.ts}`
- Modify: `packages/ui/src/pages/forum/discussions/{feed-page.tsx:176-187,topic-page.tsx:232-243}`, `packages/ui/src/pages/forum/qa/{category-page.tsx:115-126,topic-page.tsx:148-159}`, `packages/ui/src/pages/forum/boards/category-page.tsx:121-132`, `packages/ui/src/index.ts`, `packages/ui/src/public-exports.test.ts`

**Interfaces:**

- Produces: `FilterChipsProps<T extends string> = { label: string; options: readonly { id: T; label: string }[]; value: T; onChange: (id: T) => void; size?: 'xs' | 'sm'; wrap?: boolean }`, `FilterChips<T>(props)`: `HStack role="group" aria-label={label} gap="2"` (with `flexWrap="wrap"` unless `wrap={false}`), one `Button` per option, `variant` `solid` when selected else `outline`, `aria-pressed`, default `size="sm"`.
- Each forum call site keeps its current `aria-label` and passes `wrap={false}` where today's `HStack` has no `flexWrap` (check each of the five).
- Not re-pointed, by design: the blog's topic rows (an "All" chip with no id, `xs` size, and the Journal's own styled buttons).

- [ ] **Step 1: Write the failing tests**: three options render three buttons in a group named by `label`; the selected one has `aria-pressed="true"` and the others `"false"`; clicking another calls `onChange` with its id; clicking the selected one calls `onChange` with the same id (the caller decides); `wrap={false}` drops the wrap class.
- [ ] **Step 2: Run** `pnpm --filter @kemo/ui exec vitest run src/components/filter-chips` — Expected: FAIL.
- [ ] **Step 3: Implement** and re-point the five forum rows; export and add to `PUBLIC`.
- [ ] **Step 4: Run** the check chain — Expected: PASS with the forum tests unchanged.
- [ ] **Step 5: Commit** — `git add packages/ui/src/components/filter-chips packages/ui/src/pages/forum packages/ui/src/index.ts packages/ui/src/public-exports.test.ts && git commit -m "refactor(ui): FilterChips replaces five forum filter rows"`

### Task 8: `UserAvatar`, `RelativeTime` and `ReactionPills`

**Files:**

- Create: `packages/ui/src/components/user-avatar/{user-avatar.tsx,index.ts}`, `packages/ui/src/components/relative-time/{relative-time.tsx,index.ts}`, `packages/ui/src/lib/relative-time.ts`, `packages/ui/src/lib/reactions.ts`
- Move: `packages/ui/src/pages/forum/reactions.tsx` (+ test) → `packages/ui/src/components/reactions/`; the `UserAvatar` and `RelativeTime` cases of `pages/forum/parts.test.tsx` and the `relativeTime`/`absoluteTime` cases of `pages/forum/content.test.ts` → tests beside the new modules
- Modify: `packages/ui/src/pages/forum/{parts.tsx,content.ts,types.ts,index.ts}` and the forum files importing the moved pieces, `packages/ui/src/index.ts`, `packages/ui/src/public-exports.test.ts`

**Interfaces:**

- Produces:
  - `UserAvatarProps = { user: { name: string; avatarSrc?: string }; size: 'xs' | 'sm' | 'md' }`, `UserAvatar(props)` — unchanged rendering; a `ForumUser` still fits.
  - `relativeTime(iso: string, now: string): string`, `absoluteTime(iso: string): string` in `lib/relative-time.ts`, with the private `MINUTE`/`HOUR`/`DAY` they need; `pages/forum/content.ts` imports them back. Both leave the forum barrel and are exported from the root through `lib`.
  - `RelativeTimeProps = { iso: string; now: string; prefix?: string }`, `RelativeTime(props)` — unchanged.
  - `lib/reactions.ts`: `REACTION_EMOJI`, `type ReactionEmoji`, `type Reaction = { emoji: ReactionEmoji; count: number; reacted?: boolean }`. `pages/forum/types.ts` keeps `ForumReaction = Reaction` and re-exports `ReactionEmoji`; `REACTION_EMOJI` leaves the forum barrel and is exported from the root through `lib`.
  - `ReactionPills`, `ReactionPillsProps` — unchanged apart from the `Reaction` type name.
- Not unified, by design: the blog's hand-built avatars (their `alt` and `aria-hidden` handling differs).

- [ ] **Step 1: Move** code and test cases; fix imports. No new behaviour, so no new failing test: the moved cases are the proof.
- [ ] **Step 2: Run** the check chain — Expected: PASS; `PUBLIC` still contains `relativeTime`, `absoluteTime`, `REACTION_EMOJI` and gains `UserAvatar`, `RelativeTime`, `ReactionPills`.
- [ ] **Step 3: Commit** — `git add packages/ui/src/components/user-avatar packages/ui/src/components/relative-time packages/ui/src/components/reactions packages/ui/src/lib/relative-time.ts packages/ui/src/lib/relative-time.test.ts packages/ui/src/lib/reactions.ts packages/ui/src/pages/forum packages/ui/src/index.ts packages/ui/src/public-exports.test.ts && git commit -m "refactor(ui): avatar, relative time and reaction pills move out of the forum"`

### Task 9: `Prose` and `OnThisPage`

**Files:**

- Move: `packages/ui/src/components/blog-prose/` → `packages/ui/src/components/prose/` (`prose.tsx`, `prose.test.tsx`); `packages/ui/src/pages/blog/journal-rail/on-this-page.tsx` → `packages/ui/src/components/on-this-page/on-this-page.tsx`
- Create: `packages/ui/src/lib/prose-types.ts`, `packages/ui/src/components/prose/index.ts`, `packages/ui/src/components/on-this-page/{on-this-page.test.tsx,index.ts}`
- Modify: `packages/ui/src/lib/blog-types.ts`, `packages/ui/src/pages/blog/index.ts`, the four files importing `blog-prose`, `packages/ui/src/pages/blog/journal-rail/post-page.tsx`, `packages/ui/src/index.ts`, `packages/ui/src/public-exports.test.ts`

**Interfaces:**

- Produces:
  - `lib/prose-types.ts`: `CoverSpec` (today's `BlogCoverSpec`) and `ProseBlock` (today's `BlogBlock`, unchanged members). `lib/blog-types.ts` keeps `type BlogCoverSpec = CoverSpec` and `type BlogBlock = ProseBlock`.
  - `Prose` (the component, renamed from `BlogProse`; props unchanged, including `size`), `ProseProps`.
  - `pages/blog/index.ts` keeps the public name with `export { Prose as BlogProse } from '../../components/prose'`.
  - `OnThisPage`, `OnThisPageItem` — unchanged, now exported.
- Not lifted, by design: `pages/console/faq-index.tsx` (a different design: sticky column that becomes a scrolling row). Pricing decides whether it needs it.

- [ ] **Step 1: Move and rename**; fix imports (internal users import `Prose`).
- [ ] **Step 2: Write the test** for `OnThisPage` (it has none of its own): items render as links to `#id` inside a `navigation` named "On this page" with an "On this page" heading; a level-3 item carries the deeper indent class; `suffix` renders after the label.
- [ ] **Step 3: Run** the check chain — Expected: PASS with `prose.test.tsx` changed only in its import and component name.
- [ ] **Step 4: Commit** — `git add packages/ui/src/components/prose packages/ui/src/components/on-this-page packages/ui/src/components/blog-prose packages/ui/src/lib/prose-types.ts packages/ui/src/lib/blog-types.ts packages/ui/src/pages/blog packages/ui/src/pages/forum/post-body.tsx packages/ui/src/index.ts packages/ui/src/public-exports.test.ts && git commit -m "refactor(ui): BlogProse becomes the shared Prose; OnThisPage moves to components"`

### Task 10: `SiteLayout`

**Files:**

- Create: `packages/ui/src/layouts/site-layout/{site-layout.tsx,site-layout.test.tsx,index.ts}`
- Modify: `packages/ui/src/pages/blog/blog-layout.tsx`, `packages/ui/src/pages/forum/forum-layout.tsx`, `packages/ui/src/index.ts`, `packages/ui/src/public-exports.test.ts`

**Interfaces:**

- Consumes: `HostLink`, `SkipLink` (`layouts/app-shell/skip-link`), `LinkButton` (Task 1).
- Produces:
  - `SiteNavItem = { label: string; href: string; current?: boolean }`
  - `SiteLayoutProps = { logo?: ReactNode; brand: string; section?: string; indexHref: string; nav?: SiteNavItem[]; navLabel: string; search?: ReactNode; actions?: ReactNode; footer?: ReactNode; year?: number; linkComponent?: LinkComponent; compact?: boolean; content?: 'page' | 'fill'; children: ReactNode }`
  - `SiteLayout(props)`: the markup the two layouts share today (root column, `h="14"` header with the brand link, `nav` hidden below `md`, spacer, footer row with `© {year} {brand}` and `suppressHydrationWarning`), plus:
    - a `SkipLink href="#main"` ("Skip to content") first, and `id="main" tabIndex={-1}` with `outline="none"` on `main`;
    - `search` rendered after the nav inside a box hidden below `md`; `actions` rendered after the spacer;
    - `compact` (the forum's header): gap `{ base: '3', md: '6' }` instead of `'6'`, and the section label hidden below `sm`;
    - `content="fill"`: the root is `h="100dvh"`, `main` is `flex="1" minH="0" display="flex" flexDirection="column" overflow="hidden"`, and the footer is not rendered. Default `'page'`.
    - without `section`, the "/ section" span is not rendered.
- `BlogLayout` and `ForumLayout` keep their props and become compositions: Blog passes `navLabel="Blog"` and the Subscribe dialog as `actions`; Forum passes `compact`, `navLabel="Forum"`, its search field as `search`, and Sign in plus the primary action as `actions` (both `LinkButton`s).

- [ ] **Step 1: Write the failing tests** in `site-layout.test.tsx`: the first link is "Skip to content" with `href="#main"` and there is exactly one `main` with `id="main"`; the brand link goes to `indexHref` and contains `brand` and `/ section`; without `section` the slash is absent; `nav` renders a `navigation` named by `navLabel` with `aria-current="page"` on the current item; an empty `nav` renders no navigation; `search` and `actions` render; the footer shows `© 2026 Kemo` with `year={2026}` and the `footer` node; `content="fill"` renders no `contentinfo`; `linkComponent` receives the brand and nav hrefs.
- [ ] **Step 2: Run** `pnpm --filter @kemo/ui exec vitest run src/layouts/site-layout` — Expected: FAIL.
- [ ] **Step 3: Implement**; reduce the two family layouts to compositions; export and add to `PUBLIC`.
- [ ] **Step 4: Run** the check chain — Expected: PASS. `blog-layout.test.tsx` and `forum-layout.test.tsx` pass unchanged; if one asserts the first link or counts links, update only that assertion and say so in the report.
- [ ] **Step 5: Run** `pnpm build && pnpm test:e2e` — Expected: 183 passed. `apps/preview/e2e/blog.spec.ts:297` tabs from the page top: if it now lands on the skip link, press Tab once more in that test and note it in the commit body.
- [ ] **Step 6: Commit** — `git add packages/ui/src/layouts/site-layout packages/ui/src/pages/blog/blog-layout.tsx packages/ui/src/pages/forum/forum-layout.tsx packages/ui/src/index.ts packages/ui/src/public-exports.test.ts apps/preview/e2e && git commit -m "refactor(ui): SiteLayout under the blog and forum layouts, with a skip link and a fill mode"`

### Task 11: `AppShell` fill mode

**Files:**

- Modify: `packages/ui/src/layouts/app-shell/{app-shell.tsx,types.ts,app-shell.test.tsx}`

**Interfaces:**

- Produces: `AppShellProps.content?: 'page' | 'fill'` (default `'page'`). In `fill`, the content column (`app-shell.tsx:76`) has no padding and no gap, is `h="calc(100dvh - {sizes.14})"` with `overflow="hidden"`, `main` is `flex="1" minH="0" display="flex" flexDirection="column"`, and `footer` is not rendered. The column carries `data-content="page" | "fill"`. `'page'` renders exactly what it renders today.

- [ ] **Step 1: Write the failing tests**: by default the column has `data-content="page"` and the footer renders; with `content="fill"` it has `data-content="fill"`, `main` still has `id="main"`, and a passed `footer` is not in the document.
- [ ] **Step 2: Run** `pnpm --filter @kemo/ui exec vitest run src/layouts/app-shell` — Expected: FAIL.
- [ ] **Step 3: Implement** with a `cva` (or a styled recipe variant) on the column and on `main`.
- [ ] **Step 4: Run** the check chain, then `pnpm build && pnpm test:e2e` — Expected: PASS, 183 passed.
- [ ] **Step 5: Commit** — `git add packages/ui/src/layouts/app-shell && git commit -m "feat(ui): AppShell fill mode for full-height pages"`

### Task 12: Preview plumbing and the starter routes

**Files:**

- Create: `apps/preview/src/lib/panel-sections.ts`, `apps/preview/e2e/helpers.ts`, `apps/preview/src/components/site/site-frame.tsx`, `apps/preview/src/components/site/site-blank-demo.tsx`, `apps/preview/src/app/blank/{fill,site,site-fill}/page.tsx`, `apps/preview/e2e/starters.spec.ts`
- Modify: `apps/preview/src/components/preview-panel.tsx`, `apps/preview/src/components/console/{console-frame.tsx,blank-demo.tsx}`, `apps/preview/e2e/{smoke,blog,forum}.spec.ts`

**Interfaces:**

- Consumes: `SiteLayout` (Task 10), `AppShell content` (Task 11), `EmptyState`, `BlankPage`.
- Produces:
  - `panelSections: { title: string; routes: { href: string; label: string }[] }[]` holding today's five arrays in today's order; `PreviewPanel` maps over it. The "Pages" section gains "Blank page: full height" (`/blank/fill`), "Standalone blank page" (`/blank/site`) and "Standalone blank page: full height" (`/blank/site-fill`).
  - `e2e/helpers.ts`: `hydrated(page: Page): Promise<void>`, `open(page: Page, path: string): Promise<void>` (goto, then `hydrated`), `watchErrors(page: Page): string[]` (console errors and `pageerror`, as the smoke loop collects them today). The three specs import these and drop their local copies.
  - `ConsoleFrameProps.content?: 'page' | 'fill'`, passed to `AppShell`. `BlankDemo({ content })`.
  - `SiteFrame({ section?, content?, children })`: `SiteLayout` with the preview's brand mark, `brand="Kemo"`, `indexHref="/"`, `navLabel="Site"`, a three-item mock nav and `linkComponent={NextLink}`.
  - `SiteBlankDemo({ content })`: a `SiteFrame` around one `h1` "Page title" and an `EmptyState`.
- The panel-order assertions (`blog.spec.ts:83`, `forum.spec.ts:141`) become `expect(sections).toEqual(expect.arrayContaining(['Pages', 'Blog', 'Forum', 'Status pages', 'Components']))`. The link-count assertions for the Blog and Forum sections stay.

- [ ] **Step 1: Write the failing e2e tests** in `starters.spec.ts`, using the helpers: `/blank/fill`, `/blank/site` and `/blank/site-fill` return 200 with one visible `h1` and no console errors; on `/blank/fill` and `/blank/site-fill`, at 1440×900 and at 375×812, `document.documentElement.scrollHeight === document.documentElement.clientHeight`; on `/blank/site` the first Tab focuses "Skip to content" and Enter moves focus to `#main`; at 375px none of the three scrolls sideways (`scrollWidth === 375`); the panel's "Pages" section lists the three new links.
- [ ] **Step 2: Run** `pnpm build && pnpm --filter @kemo/preview exec playwright test e2e/starters.spec.ts` — Expected: FAIL (404s).
- [ ] **Step 3: Implement** the data-driven panel, the helpers (re-pointing the three specs), `ConsoleFrame`'s `content`, `SiteFrame`, the demos and the three routes (each a server `page.tsx` with a metadata title, rendering its client demo).
- [ ] **Step 4: Run** the check chain, then `pnpm build && pnpm test:e2e` — Expected: PASS; 183 existing tests plus the new file.
- [ ] **Step 5: Commit** — `git add apps/preview/src/lib/panel-sections.ts apps/preview/src/components/preview-panel.tsx apps/preview/src/components/console apps/preview/src/components/site apps/preview/src/app/blank apps/preview/e2e && git commit -m "feat(preview): data-driven panel, shared e2e helpers, SiteFrame and full-height starter pages"`

### Task 13: Guide, known issues, gallery and final verification

**Files:**

- Create: `docs/shared-pieces.md`
- Modify: `README.md` (Documentation table), `docs/development.md` (e2e paragraph: one sentence on `e2e/helpers.ts` and `starters.spec.ts`), `docs/known-issues.md`, `docs/status-pages.md` (the starter routes), `apps/preview/gallery/manifest.ts`, `docs/gallery/**`

**Interfaces:**

- `docs/shared-pieces.md`: an intro paragraph, then one table per location (`components/`, `layouts/`, `lib/`) with the export, what it is for and its props in one line; a "Rules" list (shared modules never import a family; a piece with new behaviour is built with its first consumer; a moved public name leaves the family barrel); a "Not shared on purpose" list matching the known-issues rows below.
- `docs/known-issues.md` gains a section "Shared lifts (2026-12-04)" with Document rows: `L1` three pager styles remain (forum's shared `Pager`, DataTable's, the blog grid's); `L2` the blog's topic chips and avatars keep their own markup; `L3` `FaqIndex` stays in `pages/console`; `L4` the tone-to-colour switches in the widgets are not shared (different properties and defaults); `L5` five comment and reply renderers remain until the shared thread arrives with Marketplace; `L6` `SiteLayout` has no mobile menu yet (About adds it).
- Gallery: three shots in the `status` family (`blank-fill`, `site-blank`, `site-blank-fill`).

- [ ] **Step 1: Write** the guide, the README row and the known-issues rows.
- [ ] **Step 2: Add** the manifest entries and run `make gallery ONLY=status,blog,forum,access,deployments` (sandbox disabled).
- [ ] **Step 3: Check for visual change.** `git status --short docs/gallery` — for every changed PNG outside the three new shots, open the old and new image. A difference caused by live widgets or the demo clock is expected: restore that file with `git checkout -- <path>`. Any other difference is a defect: fix it in the task that caused it, then re-capture.
- [ ] **Step 4: Final verification** — `make check` exits 0; `pnpm build && pnpm test:e2e` passes; `git status --porcelain` is empty after the commit; `git log --oneline` shows one commit per task plus review fixes.
- [ ] **Step 5: Commit** — `git add docs/shared-pieces.md README.md docs/development.md docs/known-issues.md docs/status-pages.md apps/preview/gallery/manifest.ts docs/gallery && git commit -m "docs: shared pieces guide, known-issues rows and starter screenshots"`
