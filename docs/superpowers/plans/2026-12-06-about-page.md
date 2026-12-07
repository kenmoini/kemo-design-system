# About Page Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the About page (one layout, the Nightfall showcase) with the site chrome and marketing sections that Contact, Careers and Pricing reuse: a phone menu, sticky and overlay headers and a columned footer on `SiteLayout`, eleven shared marketing components, `AboutPage`, and the preview route with tests, gallery and guide.

**Architecture:** `SiteLayout` grows by opt-in props in three steps (phone menu, header modes, columned footer), so the blog and forum change only below `md`. The marketing sections are content-as-props components under `packages/ui/src/components/marketing`; `AboutPage` in `packages/ui/src/pages/about` arranges ten of them inside `SiteLayout` with `header="overlay"`. The preview supplies one `SiteChrome` and the mock content.

**Tech Stack:** React 19, Next.js 16 App Router (standalone and static-export builds), Panda CSS 2.5, Ark UI 5.40 / Park UI components, `lucide-react`, Vitest + Testing Library (jsdom), Playwright.

**Spec:** `docs/superpowers/specs/2026-12-06-about-page-design.md` (its "Decisions" and "Our calls" are binding). The look is `docs/superpowers/specs/assets/2026-12-06-about-playback.html`. It builds on `docs/superpowers/specs/2026-12-04-example-families-roadmap.md` (the last two sections override the earlier text), `docs/shared-pieces.md` and `docs/park-ui.md` ("Composing the components").

## Global Constraints

- **Synced files are never hand-edited:** `packages/ui/src/components/ui/**` (except `password-input.tsx`), `src/theme/recipes/**`, `src/theme/colors/**`, `global-css.ts`, `conditions.ts`, `text-styles.ts`. No task here needs a port transform; if one seems needed, stop and report.
- No new npm dependencies in the library or the preview.
- Inside `packages/ui/src/**`: relative styled-system imports, Park components from `components/ui`, tokens only, static style props (a variant is a `cva` or a conditional between literal values; a style prop fed by a variable is not extracted), `'use client'` on every file with hooks or event handlers. Shared modules (`components/**`, `layouts/**`, `lib/**`) never import `pages/**`.
- A component that forwards a recipe variant (`size`, `variant`, `colorPalette`) to a Park component passes literal values, or is tracked through `track()` in `packages/ui/panda.config.ts` with a row in `packages/ui/src/panda-manifest.test.ts`.
- Park's unstyled slots (triggers, inputs) are composed `asChild` onto `Button`, `IconButton` or `Input`. A `Drawer.CloseTrigger` is a corner button; a footer action is a plain button.
- New public names: value names into `PUBLIC` in `packages/ui/src/public-exports.test.ts`, type names into `packages/ui/src/public-types.test.ts`, in sorted position; never remove one.
- The preview imports the library only from the `@kemo/ui` root and its own modules through `@/`. It depends only on `@kemo/ui`, `lucide-react`, `next`, `next-themes` and React.
- Exactly one `h1` per page. A control whose href or callback is absent is not rendered. Nothing is shown by colour alone. Focus returns to the control that opened a dialog or drawer when it closes.
- Library pages never fire toasts and never call a network. No `Math.random`, no wall clock.
- Forced-dark blocks use `className="dark"` on the block (as `pages/status/status-layout.tsx` does); inside them the accent is neutral (known issue U3).
- Breakpoints: "phone" is below `md`; use the library's `useMediaQuery` and `MEDIA_MD` / `MEDIA_LG` when a width must be known in script.
- The preview has two builds. Links go through `linkComponent`; the current nav link is computed with `useCurrentPath` from `apps/preview/src/lib/current-path.ts`; in-page links are plain hashes.
- **Check chain before every commit:** `pnpm --filter @kemo/ui lib && pnpm test && pnpm typecheck && pnpm lint && pnpm format:check`.
- **E2E:** tasks that touch `apps/preview`, a layout or a page run `pnpm build && pnpm test:e2e` (built preview on :3100, sandbox disabled). The owner's dev server on :3000 is never stopped. E2E, gallery and `make pages-e2e` never run at the same time.
- New e2e specs use `guardErrors`, `hydrated` and `open` from `apps/preview/e2e/helpers.ts`.
- **Visual baseline:** before Task 1 the controller captures the gallery of the `blog`, `forum` and every other existing family from the pre-phase commit in a scratch copy and keeps it in the plan's workspace. "Unchanged" below means byte-identical to that baseline.
- Stage by explicit path only; one commit per task on `main`; no push. Starting counts: 1,099 library tests, 99 preview, 37 script, 301 e2e.

## Review Focus

1. **The clear bar over a light surface.** Landing on `/about#story`, reloading mid-page, or resizing must never leave white bar text over light content: the bar is solid whenever the hero's content end is above the bar. Pinned in Task 3 (unit: initial state from the marker's position) and Task 10 (e2e: open `/about#story`, expect the solid bar).
2. **A hero that comes or goes under one layout instance** (client-side navigation inside a persisting layout). The layout must re-evaluate when its children change. Pinned in Task 3 (unit: rerender with and without `SiteHeroEnd`).
3. **The phone menu left open or the page left locked.** Growing the viewport to `md` with the drawer open, or following a link, must close it and release scroll and `inert`. Pinned in Task 1 (unit) and Task 10 (e2e: after closing, the page scrolls and the hero button takes focus).
4. **A carousel with fewer slides than a page** (one or two slides at desktop width): no empty page, no dots, both arrows disabled or absent. Pinned in Task 7.
5. **The static export.** Under a base path with trailing slashes the current nav link is still marked and `#story` still lands on the story. Pinned in Task 10 (`e2e-pages`).
6. **The solid bar's theme.** After the clear (forced-dark) state the bar must follow the host theme again, in both themes. Pinned in Task 10.
7. **An existing page that looks different at desktop width.** Pinned by the baseline comparison in Task 11.

---

### Task 1: The phone menu on `SiteLayout`

**Files:**

- Modify: `packages/ui/src/layouts/site-layout/site-layout.tsx` (a new sibling file for the stateful menu is fine), `site-layout.test.tsx`, `packages/ui/src/layouts/site-layout/index.ts`
- Modify only if the forum bar overflows 375 px: `packages/ui/src/pages/forum/forum-layout.tsx` and its test
- Test: `apps/preview/e2e/blog.spec.ts`, `forum.spec.ts`, `starters.spec.ts` (one new test each)
- Modify: `docs/known-issues.md` (L6), `docs/shared-pieces.md` (`SiteLayout` row)

**Interfaces:**

- Produces on `SiteLayoutProps`: `menuActions?: ReactNode` (the foot of the phone menu); `actionsFrom?: 'base' | 'md'` (default `'base'`; with `'md'` the `actions` box is hidden below `md`).
- Below `md`, when `nav` has items or `menuActions` is given: an `IconButton` named "Open menu" at the end of the bar (after `actions`). It opens a Park `Drawer` (`placement="end"`, `size="xs"`) with a visible title "Menu", a corner close button named "Close menu", a `nav` named by `navLabel` holding the links stacked (each through `linkComponent`, `aria-current` kept), and `menuActions` in a footer pinned to the bottom, stacked full width. Neither `search` nor `actions` is rendered in the drawer.
- Activating a link closes the drawer. Reaching `md` while it is open closes it. Focus returns to "Open menu".

- [ ] **Step 1: Write the failing unit tests** in `site-layout.test.tsx`: no menu button without `nav` and `menuActions`; with `nav`, the button exists and the drawer, once opened, shows the title, the links in order with the current one marked, and no search; `menuActions` render in the drawer and not in the bar; `actionsFrom="md"` marks the actions box (assert the class or data attribute you choose, once, by a stable `data-` attribute); clicking a link closes the drawer; with `matchMedia` reporting `md`, an open drawer closes.
- [ ] **Step 2: Run** `pnpm --filter @kemo/ui test -- site-layout` — Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Write the e2e tests**: at 375×800 on `/blog/editorial-list`, `/forum/boards` and `/blank/site`, "Open menu" opens a dialog named "Menu" holding that page's nav links; Escape closes it and focus is on the button. Run `pnpm build && pnpm test:e2e`. If any of the twelve forum routes now scrolls sideways at 375 px, apply the spec's fallback (Our call 5: the forum's Sign in shows from `sm` and is repeated in `menuActions`; the primary action stays in the bar) and add a unit test for it.
- [ ] **Step 5: Run** the check chain and the e2e suite — Expected: PASS (304).
- [ ] **Step 6: Docs**: reword L6 to what is left (the `search` slot is hidden below `md`; the forum's index pages render their own field, its topic and composer pages have none); add the two props to the `SiteLayout` row of `docs/shared-pieces.md`.
- [ ] **Step 7: Commit** — `git commit -m "feat(ui): SiteLayout opens its links in a drawer on phones"`.

### Task 2: The preview panel's trigger hides behind a modal

**Files:**

- Modify: `apps/preview/src/components/preview-panel.tsx`, `apps/preview/e2e/smoke.spec.ts` (one new test), `docs/known-issues.md` (delete K2)

**Interfaces:**

- Produces: while a modal dialog other than the panel itself is open (an element with `aria-modal="true"`), the trigger `[data-testid="preview-panel-trigger"]` is not displayed. The auth pages' always-open, non-modal drawer does not count: the trigger stays visible there. The panel still opens, closes and navigates as today.

- [ ] **Step 1: Write the failing e2e test** "the preview panel's trigger steps aside for a modal": on `/components/overlays`, open the Drawer example, expect the trigger hidden; close it, expect it visible; on `/login`, expect it visible.
- [ ] **Step 2: Run** `pnpm build && pnpm test:e2e -- smoke` — Expected: FAIL on the new test.
- [ ] **Step 3: Implement** (a `MutationObserver` on `document.body` for `[aria-modal="true"]` is enough).
- [ ] **Step 4: Run** the check chain, `pnpm build && pnpm test:e2e` — Expected: PASS (305).
- [ ] **Step 5: Commit** — `git commit -m "fix(preview): the panel's trigger hides while a modal is open"`.

### Task 3: Header modes and the contained row

**Files:**

- Modify: `packages/ui/src/layouts/site-layout/site-layout.tsx`, `site-layout.test.tsx`, `index.ts`, `packages/ui/src/public-exports.test.ts`
- Modify: `docs/shared-pieces.md`

**Interfaces:**

- Produces on `SiteLayoutProps`: `header?: 'static' | 'sticky' | 'overlay'` (default `'static'`, ignored when `content="fill"`); `contained?: boolean` (default `false`).
- Produces `SiteHeroEnd`: a public component that renders a zero-height, `aria-hidden` marker. A hero places it after its content (below its buttons, above its bottom padding). The layout looks for the first one inside `main`.
- The header element carries `data-header="static|sticky|overlay"`, `data-clear` while it is clear and `data-scrolled` once the page has scrolled; tests and e2e read these.
- `sticky`: the bar stays at the top (`zIndex="sticky"`), with a shadow while `data-scrolled`. `overlay`: sticky, and `main` starts under the bar; while the marker is below the bar's lower edge the bar is clear (transparent, no border, forced dark); otherwise, and when no marker exists, it is today's solid bar. The first paint with a marker present is clear and without one is solid, before any script runs. The colour change is a transition, removed under `prefers-reduced-motion`.
- In `sticky` and `overlay`, an element inside `main` reached by a hash, and `main` itself, are not hidden under the bar.
- `contained`: the inner rows of the header and (Task 4) the footer are centred with `maxW="72rem"` and the existing gutters. Export the width once as `SITE_MAX_W` from the layout's folder for Task 5 (internal, not in the root barrel).

- [ ] **Step 1: Write the failing unit tests**: default renders `data-header="static"` and no `data-clear`; `sticky`; `overlay` with a `SiteHeroEnd` child is clear initially; `overlay` without one is solid; with a mocked `IntersectionObserver`, reporting the marker above the bar removes `data-clear` and reporting it below restores it; rerendering without the marker makes it solid and with it clear again; `content="fill"` ignores `header`; `contained` marks both inner rows.
- [ ] **Step 2: Run** `pnpm --filter @kemo/ui test -- site-layout` — Expected: FAIL.
- [ ] **Step 3: Implement.** (CSS `:has()` on the marker gives the right first paint without script; an observer keeps it right afterwards.)
- [ ] **Step 4: Run** the check chain and `pnpm build && pnpm test:e2e` — Expected: PASS (305; no page uses the new modes yet).
- [ ] **Step 5: Docs**: the two props and `SiteHeroEnd` in `docs/shared-pieces.md`, with the note that a logo used with `overlay` must draw in the current text colour.
- [ ] **Step 6: Commit** — `git commit -m "feat(ui): SiteLayout's sticky and overlay headers"`.

### Task 4: The columned footer and `SiteChrome`

**Files:**

- Modify: `packages/ui/src/layouts/site-layout/site-layout.tsx` (or a sibling file), `site-layout.test.tsx`, `index.ts`, `packages/ui/panda.config.ts`, `packages/ui/src/theme/theme.test.ts`, `packages/ui/src/public-types.test.ts`
- Modify: `docs/shared-pieces.md`

**Interfaces:**

- Produces types: `SiteFooterGroup = { title: string; links: SiteNavItem[] }`; `SiteChrome = Pick<SiteLayoutProps, 'logo' | 'brand' | 'indexHref' | 'nav' | 'navLabel' | 'actions' | 'actionsFrom' | 'menuActions' | 'footerNav' | 'tagline' | 'legal' | 'footerTone' | 'contained' | 'year' | 'linkComponent'>`.
- Produces on `SiteLayoutProps`: `footerNav?: SiteFooterGroup[]`, `tagline?: string`, `legal?: SiteNavItem[]`, `footerTone?: 'plain' | 'dark'` (default `'plain'`).
- Produces the semantic colour token `nightfall` (`#130c1f` in both modes), beside `canvas` in `panda.config.ts`.
- With at least one group that has links, the footer is columned: the brand (logo and name, a link to `indexHref`) over `tagline`; then the groups, each a titled list, inside one `nav` named "Footer"; then a base row above a rule with `© {year} {brand}`, the existing `footer` node if given, and `legal` as a list. Groups without links are not rendered. Without such a group the one-row footer renders exactly as today. `footerTone="dark"` forces dark on the footer over `bg="nightfall"`; it applies to the columned footer only.
- Layout: from `md`, the brand column then the groups in a row; below `md`, the brand column full width and the groups two across; the base row stacks below `sm`.

- [ ] **Step 1: Write the failing tests**: the one-row footer is unchanged without `footerNav` (snapshot the footer's HTML before the change and assert it afterwards); the columned footer's landmark, group titles, link order, tagline, legal list and `footer` node in the base row; a group without links is skipped and an all-empty `footerNav` gives the one-row footer; `footerTone="dark"` puts `dark` on the footer; `token('colors.nightfall')` resolves in `theme.test.ts`.
- [ ] **Step 2: Run** `pnpm --filter @kemo/ui test -- site-layout theme` — Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** the check chain and `pnpm build && pnpm test:e2e` — Expected: PASS (305).
- [ ] **Step 5: Docs**: the four props and the two types in `docs/shared-pieces.md`.
- [ ] **Step 6: Commit** — `git commit -m "feat(ui): SiteLayout's columned footer and the SiteChrome type"`.

### Task 5: Marketing sections, part one

**Files:**

- Create: `packages/ui/src/components/marketing/{marketing-section,section-heading,hero,stats-band,logo-cloud,cta-band}.tsx`, a test file beside each, `packages/ui/src/components/marketing/index.ts`
- Modify: `packages/ui/src/index.ts` (`export * from './components/marketing'`), `public-exports.test.ts`, `public-types.test.ts`

**Interfaces** (each component exports its props type as `<Name>Props`):

- `MarketingSection({ id?, children, ...style })`: a `section` centred at `SITE_MAX_W` with the header's gutters and the standard space above it.
- `SectionHeading({ eyebrow?, title, description?, actions?, align?: 'start' | 'center', id? })`: eyebrow, an `h2` carrying `id`, an optional line, and `actions` at the end of the row.
- `Hero({ eyebrow?, title, lede?, actions?, tone?: 'night' | 'plain', align?: 'center' | 'start' })`: renders the `h1`; `tone="night"` (default) is `bgGradient="auth"`, forced dark, full width, with top padding that clears an overlay bar and bottom padding deep enough for an overlapping `StatsBand`; renders `SiteHeroEnd` after its content. `align` defaults to `'center'`.
- `StatsBand({ label, items: { value: string; label: string }[], overlap?: boolean })`: a `dl` named by a visually hidden `label`; four across from `md`, two below; `overlap` pulls it over the section above. Renders nothing for an empty list.
- `LogoCloud({ label, logos: { name: string; src?: string }[] })`: the visible `label` names a list; a logo without `src` is its name as a muted wordmark, with `src` an image whose `alt` is the name. Nothing for an empty list.
- `CtaBand({ title, description?, actions?, tone?: 'night' | 'plain' })`: an inset rounded band with an `h2`; `night` is the gradient, forced dark.

- [ ] **Step 1: Write the failing tests**: `Hero` renders one `h1`, its eyebrow, lede and actions, a `SiteHeroEnd` marker after them, and `dark` only for `night`; `SectionHeading` renders an `h2` with the given `id`; `StatsBand` is a named `dl` with a `dt`/`dd` pair per item and nothing when empty; `LogoCloud` is a named list, wordmark versus image, nothing when empty; `CtaBand` renders an `h2` and its actions.
- [ ] **Step 2: Run** `pnpm --filter @kemo/ui test -- marketing` — Expected: FAIL.
- [ ] **Step 3: Implement**, reading sizes and spacing from the playback (the spec's "The look" gives the text styles).
- [ ] **Step 4: Run** the check chain — Expected: PASS.
- [ ] **Step 5: Commit** — `git commit -m "feat(ui): marketing hero, stats band, logo cloud, section heading and closing band"`.

### Task 6: Marketing sections, part two

**Files:**

- Create: `packages/ui/src/components/marketing/{media-split,feature-grid,team-grid,testimonial,timeline}.tsx` and a test beside each
- Modify: `packages/ui/src/components/marketing/index.ts`, `public-exports.test.ts`, `public-types.test.ts`

**Interfaces:**

- `MediaSplit({ id?, eyebrow?, title, children, media, reverse? })`: a `MarketingSection` with an `h2` and `children` beside `media` from `md` (text first unless `reverse`), stacked below with the text first. `id` goes on the section, which is focusable by script (`tabIndex={-1}`) so a hash link can move focus to it.
- `FeatureGrid({ items: { icon?: ReactNode; title: string; description: string }[], columns?: 2 | 3 | 4 })`: a list of cards; default four across from `lg`, two from `md`, one below (icon beside the text on phones). Nothing when empty.
- `TeamGrid({ people: TeamPerson[] })` with `TeamPerson = { name: string; role: string; location?: string; initials?: string; cover?: 1 | 2 | 3 | 4 | 5 | 6; image?: { src: string; alt: string } }`: a list; each tile is a `BlogCover` (the preset given, or one picked stably from the name) with decorative initials (given, or the first letters of the first and last name), or the image; then the name and "role · location". Four across from `lg`, three from `md`, two below.
- `Testimonial({ quote, name, role?, avatar? })`: a `figure` holding a `blockquote` and a `figcaption`.
- `Timeline({ items: { label: string; text: string }[] })`: an `ol`; a horizontal rule with a dot per item from `md`, a vertical rule below. Nothing when empty.

- [ ] **Step 1: Write the failing tests**: semantics above for each; `TeamGrid` picks the same preset for the same name on two renders, derives initials, marks them `aria-hidden`, and swaps in an image with its `alt`; `MediaSplit`'s section carries `id` and `tabIndex={-1}`; empty lists render nothing.
- [ ] **Step 2: Run** `pnpm --filter @kemo/ui test -- marketing` — Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** the check chain — Expected: PASS.
- [ ] **Step 5: Commit** — `git commit -m "feat(ui): marketing split, feature grid, team grid, testimonial and timeline"`.

### Task 7: The media carousel

**Files:**

- Create: `packages/ui/src/components/marketing/media-carousel.tsx`, `media-carousel.test.tsx`
- Modify: `packages/ui/src/components/marketing/index.ts`, `public-exports.test.ts`, `public-types.test.ts`

**Interfaces:**

- `MediaCarousel({ id?, label, eyebrow?, title, slides: { cover: BlogCoverSpec; caption: string }[] })`: a `MarketingSection` whose heading row holds the `h2` and, at its end, previous and next buttons named "Previous slides" and "Next slides"; Park's `Carousel` named by `label`, with a `BlogCover` per slide and its caption over the lower edge; dots below, one per page.
- Slides per page: three from `lg`, two from `md`, one below. No loop, no autoplay. At the first page "Previous slides" is disabled, at the last "Next slides". With no more slides than one page holds there are no dots and both buttons are disabled. Nothing renders for an empty list.
- A gradient slide's caption is its text; an image slide uses the spec's `alt` and still shows the caption.

- [ ] **Step 1: Write the failing tests**: six slides at a mocked `lg` width give two pages, two dots and a disabled "Previous slides"; "Next slides" moves to page two and disables itself; three slides at `lg` give no dots and two disabled buttons; one slide; an empty list renders nothing; the carousel region is named by `label`.
- [ ] **Step 2: Run** `pnpm --filter @kemo/ui test -- media-carousel` — Expected: FAIL.
- [ ] **Step 3: Implement.** The server render and the first client render must agree (no hydration warning) and the desktop layout must not jump: lay the slides out with CSS widths per breakpoint, and tell Ark the page size after mount.
- [ ] **Step 4: Run** the check chain — Expected: PASS.
- [ ] **Step 5: Commit** — `git commit -m "feat(ui): the marketing media carousel"`.

### Task 8: `AboutPage`

**Files:**

- Create: `packages/ui/src/pages/about/{types.ts,content.ts,about-page.tsx,about-page.test.tsx,test-content.tsx,index.ts}`
- Modify: `packages/ui/src/index.ts`, `public-exports.test.ts`, `public-types.test.ts`

**Interfaces:**

- `AboutContent`: `hero: { eyebrow?: string; title: string; lede?: string }`; optional `stats: { label: string; items: StatsBandProps['items'] }`, `logos: { label: string; items: LogoCloudProps['logos'] }`, `story: { eyebrow?: string; title: string; paragraphs: ReactNode[]; cover: BlogCoverSpec; caption?: string }`, `values: { eyebrow?: string; title: string; items: FeatureGridProps['items'] }`, `life: { eyebrow?: string; title: string; label: string; slides: MediaCarouselProps['slides'] }`, `team: { eyebrow?: string; title: string; description?: string; people: TeamPerson[] }`, `testimonial: TestimonialProps`, `timeline: { eyebrow?: string; title: string; items: TimelineProps['items'] }`, `cta: { title: string; description?: string }`.
- `aboutLabels = { openRoles: 'See open roles', story: 'Read our story', contact: 'Contact us' }` in `content.ts`; type `AboutLabels`.
- `AboutPage({ chrome, content, careersHref?, contactHref?, storyId = 'story', labels? })` with `chrome: SiteChrome` and `labels?: Partial<AboutLabels>`: renders `SiteLayout {...chrome} header="overlay"` and, in order, `Hero`, `StatsBand overlap`, `LogoCloud`, `MediaSplit id={storyId}`, values, `MediaCarousel`, team, `Testimonial`, `Timeline`, `CtaBand`.
- Buttons are `LinkButton`s through `chrome.linkComponent`: hero solid `openRoles` to `careersHref` and outline `story` to `#${storyId}` (a plain anchor, not the link component); closing band outline `contact` to `contactHref` and solid `openRoles` to `careersHref`. A button without its href, the story button without a story, a section without its data, and the closing band with neither href are not rendered.

- [ ] **Step 1: Write the failing tests** with a full `test-content.tsx`: one `h1`; the six `h2`s in order (story, values, life, team, timeline, closing band); the numbers list is named; the header is `data-header="overlay"`; hero and closing-band hrefs; each optional section omitted in turn removes its heading and nothing else; no `careersHref` removes both "See open roles" buttons; neither href removes the closing band; `labels` overrides one label.
- [ ] **Step 2: Run** `pnpm --filter @kemo/ui test -- about` — Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** the check chain — Expected: PASS.
- [ ] **Step 5: Commit** — `git commit -m "feat(ui): the About page"`.

### Task 9: The preview's site chrome and `/about`

**Files:**

- Create: `apps/preview/src/lib/site-chrome.tsx`, `apps/preview/src/lib/mock-about.tsx`, `apps/preview/src/components/about/about-demo.tsx`, `apps/preview/src/app/about/page.tsx`
- Modify: `apps/preview/src/components/brand-mark.tsx`, `apps/preview/src/lib/panel-sections.ts`, the home page's list of pages (`apps/preview/src/app/page.tsx` or the module it renders), `docs/known-issues.md`

**Interfaces:**

- `BrandMark({ letter, tone?: 'gray' | 'current' })`: `'gray'` (default) is today's mark, unchanged; `'current'` fills the square with the current text colour and draws the letter in the colour behind it, so it reads on the clear bar, both solid bars and the dark footer.
- `useSiteChrome(): SiteChrome` in `site-chrome.tsx` (a hook, because the current link comes from `useCurrentPath`): brand "Kemo", `logo` the `current` mark with letter "K", `indexHref="/"`, `navLabel="Site"`, nav About (`/about`), Blog (`/blog`), Community (`/forum`); `actions` an outline, small "Sign in" to `/login` with `actionsFrom="md"`; `menuActions` a solid "See open roles" (`/careers`) above an outline "Sign in"; `footerNav` Product (Console `/dashboard`, Components `/components`), Company (About, Blog), Support (FAQ `/faq`, Community `/forum`); `tagline` "Calm deployments for teams that run their own services."; `legal` Privacy `#privacy`, Terms `#terms`; `footerTone="dark"`, `contained`, `year={2026}`, `linkComponent` Next's `Link`.
- `aboutContent: AboutContent` in `mock-about.tsx`: the playback's copy, word for word; four stats under the label "Kemo in numbers"; six wordmarks; eight people (the blog mock's four authors with the same names and roles, plus Luis Ferreira, Noor Haddad, Ifeoma Chukwu, Sven Olsen) with the places in the playback; six Life at Kemo slides (the three captions in the playback, then "Release day", "Support rota", "Team week, Lisbon"); four values with `lucide-react` icons; five milestones.
- `/about`: a server `page.tsx` with `metadata.title = 'About'` rendering the client `AboutDemo`, which renders `AboutPage` with `careersHref="/careers"` and `contactHref="/contact"`. `SiteFrame` and the starters are not touched.
- The panel gains `{ href: '/about', label: 'About' }` under "Pages", after "FAQ".
- Known issues: a new row in a section "About page and site chrome (2026-12-06)": "See open roles" and "Contact us" lead to the 404 page until Careers and Contact land; delete it with the second of the two.

- [ ] **Step 1: Implement** the files above.
- [ ] **Step 2: Run** the check chain, then `pnpm build && pnpm test:e2e` — Expected: PASS (305; `/about` gets its own spec in Task 10). Open `/about` in the built preview at 1440 and 375 in both themes and compare it with the playback, section by section; fix what differs and list anything you could not match.
- [ ] **Step 3: Commit** — `git commit -m "feat(preview): the About page and the company site chrome"`.

### Task 10: End-to-end tests

**Files:**

- Create: `apps/preview/e2e/about.spec.ts`
- Modify: `apps/preview/e2e-pages/pages.spec.ts`

**Interfaces:**

- Consumes: `data-header`, `data-clear`, `data-scrolled` on the header (Task 3); the names "Open menu", "Menu", "Close menu" (Task 1); "Previous slides", "Next slides" (Task 7); the preview-panel trigger rule (Task 2).

- [ ] **Step 1: Write `about.spec.ts`**:
  - `/about` answers 200 with one `h1` and no console error; no horizontal scroll at 375 and at 768.
  - The bar: at the top `data-clear` is set and its computed background is transparent; after scrolling the values heading to the top it is not clear and has a background; back at the top it is clear again; the same in the dark theme, where the solid bar's background differs from the light theme's.
  - Opening `/about#story` directly shows the solid bar and the story heading below it.
  - The footer's background is the same colour in both themes; a values card's is not.
  - Phone menu at 375: opens; holds About (current), Blog, Community, "See open roles" and "Sign in"; the preview panel's trigger is hidden and "Sign in" is clickable; Escape closes it with focus on "Open menu", after which the page scrolls; "Blog" navigates and no dialog is open there; growing the viewport to 1024 closes it.
  - "Read our story" brings the story heading into the viewport below the bar.
  - Carousel at 1440: "Previous slides" is disabled; "Next slides" shows the fourth slide's caption and disables itself; a dot returns to page one; with the carousel focused, the right arrow key moves it.
  - The hero's and the closing band's buttons carry `/careers` and `/contact`.
- [ ] **Step 2: Add to `pages.spec.ts`**: `${BASE}/about/` loads without error, the Site nav marks About current, and "Read our story" lands on the story.
- [ ] **Step 3: Run** `pnpm build && pnpm test:e2e`, then `make pages-e2e` — Expected: PASS. A test that fails because the page is wrong is fixed in the page, not in the test; list each such fix.
- [ ] **Step 4: Commit** — `git commit -m "test(preview): the About page end to end, on both builds"`.

### Task 11: Gallery, docs and final verification

**Files:**

- Modify: `apps/preview/gallery/manifest.ts`, `gallery.spec.ts`, `write-index.ts`
- Create: `docs/about-page.md`, PNGs under `docs/gallery/about/`
- Modify: `docs/gallery/README.md` (generated), `docs/shared-pieces.md`, `docs/development.md`, `README.md`, `docs/superpowers/specs/2026-12-04-example-families-roadmap.md` (the Order table's About row: one layout, `/about`)

**Interfaces:**

- `GalleryShot` gains `viewport?: { width: number; height: number }` (default the config's 1440 by 900) and `fullPage?: boolean` (default `true`); `gallery.spec.ts` applies them before navigation; the generated README says "phone" or "viewport only" under such a shot.
- Family `about` after `settings`, guide `../about-page.md`, shots: `about` (both themes); `about-scrolled` (`fullPage: false`, `setup` scrolls the values heading to the top; both themes); `about-phone` (`viewport` 375 by 812; both themes); `about-phone-menu` (`viewport` 375 by 812, `fullPage: false`, `setup` opens the menu; light only).

- [ ] **Step 1: Extend the gallery** and add the family. Capture with `make gallery ONLY=about`, open every PNG (crop the tall ones) and compare with the playback.
- [ ] **Step 2: Baseline comparison**: `make gallery`, then compare every re-captured PNG outside `docs/gallery/about/` with the controller's baseline. Byte-identical files are restored with `git checkout --`. Any other difference is reported with the file name and what changed; do not commit it.
- [ ] **Step 3: Write `docs/about-page.md`** in the shape of `docs/forum-pages.md`: what the family exports, the `AboutContent` shape, the chrome a host passes (with the overlay header's rule and the logo's colour), the marketing sections table, the preview route, a "Screenshots:" line. Read the source for every statement; do not write from this plan.
- [ ] **Step 4: Update** `docs/shared-pieces.md` (a "Marketing sections" table; confirm the `SiteLayout` rows from Tasks 1, 3 and 4), `docs/development.md` (what `about.spec.ts` and the Pages check cover; the two gallery fields), `README.md` (the pages table, the guides list, roadmap item 9's "done so far") and the roadmap's Order row.
- [ ] **Step 5: Final verification**: the check chain; `pnpm build && pnpm test:e2e`; `make pages-e2e`; `node scripts/park-ui/sync.mjs port` leaves the tree unchanged; `git status --short` is empty after the commit.
- [ ] **Step 6: Commit** — `git commit -m "docs: the About page guide, the marketing sections and the About screenshots"`.
