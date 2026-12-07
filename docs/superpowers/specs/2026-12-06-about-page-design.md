# About page, the marketing sections and the site chrome

Date: 2026-12-06. Status: all three mockup screens approved in the visual brainstorm. Everything under
"Our calls" was decided by the author of this document, not by the owner.

Builds on: `docs/superpowers/specs/2026-12-04-example-families-roadmap.md` (Phase 1, and its two "Changes
made during the … build" sections, which override the earlier text), `docs/shared-pieces.md` and
`docs/park-ui.md` ("Composing the components").

Mockups (fragments for the brainstorm frame; they render standalone in a browser):

- `docs/superpowers/specs/assets/2026-12-06-about-layouts.html` (four layouts; B, "Nightfall showcase", chosen)
- `docs/superpowers/specs/assets/2026-12-06-about-chrome.html` (clear bar over the hero, drawer menu, dark
  columned footer chosen)
- `docs/superpowers/specs/assets/2026-12-06-about-playback.html` (approved as shown; **this is the reference
  for the look** at desktop and phone width, in both themes)

## Intent

The design system has no marketing page. Every public page so far is a reading page (blog, forum) under a
plain top bar whose links vanish on phones. This phase builds the first one, an About page for the fictional
company behind the console demos, and with it the pieces every later public family stands on: a site header
that can sit clear over a gradient hero, a phone menu, a columned footer, and a set of marketing sections.
Contact, Careers and Pricing come next and reuse all of it.

| Part               | What it is                                                                                    |
| ------------------ | --------------------------------------------------------------------------------------------- |
| Site chrome        | `SiteLayout` gains a sticky and an overlay header, a phone menu drawer and a columned footer  |
| Marketing sections | Eleven shared components under `components/marketing` (hero, stats, logos, team, timeline, …) |
| About page         | `AboutPage` in `pages/about`: one layout, ten sections, content passed in as data             |
| Preview            | `/about`, a shared site chrome for the preview's standalone pages, e2e, gallery, guide        |

## Goals, non-goals, anti-goals

**Goals**

- The page in the playback mockup, at 1440, 768 and 375 px, in the light and dark host themes.
- A visitor on a phone can reach every top-bar link of every `SiteLayout` page, including the blog, the
  forum and the standalone starters (closes the navigation half of known issue L6).
- The marketing sections are shared pieces with content passed as props, written against their next three
  consumers (Contact, Careers, Pricing), not private parts of the About page.
- Keyboard and screen-reader use works throughout: one `h1`, an `h2` for each of the six headed sections
  (story, values, life, team, timeline, closing band), real lists, a menu that traps and returns focus, a
  carousel that can be driven without a pointer.
- Nothing loads from a network: portraits and photos are the gradient covers the blog uses, with a slot for a
  host's real image.

**Non-goals**

- A second or third About layout. The owner chose one (see Decisions); the roadmap's `/about/[variant]`
  becomes `/about`.
- Markdown or a CMS. Content is typed data; the story's paragraphs are `ReactNode`s.
- A team page, a press page, a careers list, a contact form (the next two phases).
- Scroll-triggered animation, parallax, video, autoplay.
- Moving the blog and the forum to the sticky header or the columned footer. They gain only the phone menu.
- Localisation.

**Anti-goals** (the phase has failed if any of these is true, even with every test green)

- The clear bar's links are unreadable or unreachable at any scroll position, width or theme.
- The page scrolls sideways at 375 px, or the phone menu leaves focus behind the drawer.
- A blog or forum page looks different at desktop width than it did before the phase.
- A marketing section only renders correctly because the preview pre-generates recipe variants.

## Constraints

- The roadmap's rules and the lessons of Phases 0.1 and 0.2 bind: no hand edits to synced files; tokens only;
  static style props and literal recipe variants (a wrapper that forwards a variant is tracked through
  `track()` in `packages/ui/panda.config.ts` and gets a row in `panda-manifest.test.ts`); shared modules never
  import `pages/**`; the root barrel names its `lib/` exports; `public-exports.test.ts` and
  `public-types.test.ts` are extended, never trimmed; Park's unstyled slots are composed `asChild` onto
  `Button`, `IconButton` and `Input`; a `CloseTrigger` is a corner button, not a footer action.
- No new npm dependencies in the library or the preview. `lucide-react` is installed in both.
- The preview imports the library only from the `@kemo/ui` root, and depends only on `@kemo/ui`,
  `lucide-react`, `next`, `next-themes` and React.
- Library pages never fire toasts and never call a network.
- "No visual change" for the blog and forum at 1440 px is proved against a same-day baseline capture of the
  commit before the phase, not against the committed PNGs.
- One commit per task on `main`; e2e and gallery share port 3100; the owner's dev server on 3000 is left alone.
- The preview has two builds (`apps/preview/next.config.ts`): the standalone server and a static export for
  GitHub Pages, served under a base path with trailing slashes. `/about` must work in both: links go through
  the host's `linkComponent`, the current nav link is marked with the preview's `useCurrentPath`, and the
  in-page `#story` link is a plain hash. The Pages smoke suite (`apps/preview/e2e-pages`, `make pages-e2e`)
  gains an About check.
- Known issue U3 applies: the theme's global CSS resets `colorPalette` to gray on every `.dark` and `.light`
  subtree, so a forced-dark block (hero, closing band, footer, the clear bar) always uses the neutral accent.

**What exists today** (read before planning)

- `packages/ui/src/layouts/site-layout/site-layout.tsx`: a 3.5rem top bar (brand, optional `/ section`, `nav`
  hidden below `md`, `search` hidden below `md`, spacer, `actions`), `main`, and a one-row footer (`footer`
  node and `© year brand`). Not sticky. `content="fill"` makes it a viewport-high column with no footer.
  `BlogLayout` and `ForumLayout` are thin wrappers; the forum passes `compact`, a search field and two
  action buttons, the blog a Subscribe button.
- The console shell opens its navigation on phones in a Park `Drawer` (`layouts/app-shell/app-shell.tsx`).
- `BlogCover` (`components/blog-cover`) draws a gradient cover from a preset (`cover1` … `cover6` with a
  stripe overlay) or a host image (`{ src, alt }`). `UserAvatar`, `LinkButton`, `Prose`, `Carousel` (Park) and
  `Image` are available. Dark is forced on a subtree with `className="dark"` (the status pages and the auth
  drawer do this).
- The preview's `SiteFrame` (`apps/preview/src/components/site/site-frame.tsx`) wraps the two standalone
  blank starters in `SiteLayout` with a three-link nav of its own (Starter, Full height, Home).
  `e2e/starters.spec.ts` and the Pages smoke suite assert those three links and the current one.
- The forum's Boards index, Boards category and Discussions feed already render their own search field in
  `main` below `md` (`pages/forum/boards/index-page.tsx`, `boards/category-page.tsx`,
  `discussions/feed-page.tsx`); the top bar's field shares the page's input ref, so it cannot be rendered
  twice.
- The preview's `BrandMark` (`apps/preview/src/components/brand-mark.tsx`) is a fixed grey square with a
  white letter, used by every demo.
- The preview panel's floating trigger sits above every modal at the bottom-end corner (known issue K2).

## Approaches

The owner picked the page layout and the chrome from mockups (see Decisions). What was left is how the pieces
are cut.

1. **Shared sections plus a thin page (chosen).** Each band of the page is a component in
   `components/marketing` that takes content as props; `AboutPage` arranges ten of them inside `SiteLayout`.
   The roadmap already promises these sections to Pricing, Careers and Contact, so building them shared now
   costs little more than building them private, and the next three specs can name them.
2. **One page component with private sections,** lifted when a second page wants one. Cheaper today, but the
   second page arrives in the very next phase, and a lift after the fact is the work Phase 0.1 existed to do.
3. **A section-list page builder** (`<MarketingPage sections={[{ type: 'hero', … }]}>`). Flexible, but it
   invents a schema nobody asked for and hides the JSX a host would want to copy.

For the clear bar: the layout owns it (chosen), because the bar, the skip link and the phone menu already
live there and three more pages need the same behaviour. A hero that paints its own floating bar would
duplicate the header.

## The look

The playback mockup is the reference. It is drawn at about 0.6 scale: read proportions and order from it and
use the nearest theme text style, not its pixel sizes. Sections sit in a centred container (72rem at most)
with the header's gutters (`4` below `md`, `7` from `md`); the hero's gradient and the footer's background
run the full width.

| #   | Section      | Desktop                                                                                                                                                         | Phone (375)                                                            |
| --- | ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------- |
| 1   | Hero         | Nightfall gradient (`gradients.auth`) to the top edge, forced dark; centred eyebrow, `h1`, lede, two buttons (solid "See open roles", outline "Read our story") | Same, buttons stacked full width                                       |
| 2   | Numbers      | Four cards in a row, overlapping the hero's lower edge by about half their height, with a soft shadow                                                           | Two by two, still overlapping                                          |
| 3   | Logos        | Centred eyebrow "Trusted by platform teams at" over six muted wordmarks spread across the row                                                                   | Three by two                                                           |
| 4   | Story        | Two columns: eyebrow, `h2`, two paragraphs; beside them a cover with a caption                                                                                  | Text, then the cover                                                   |
| 5   | Values       | Eyebrow and `h2`, then four cards (icon tile, title, one line)                                                                                                  | One column; icon to the left of the text                               |
| 6   | Life at Kemo | Eyebrow and `h2` with previous/next arrows at the end of the heading row; three covers a page; dots below                                                       | One cover a page                                                       |
| 7   | Team         | Eyebrow, `h2`, one line; eight portrait tiles, four across (gradient with initials), name, then "role · place"                                                  | Two across; the first four people                                      |
| 8   | Quote        | One card: the quote in large type, and beside it an avatar, name and role                                                                                       | Stacked                                                                |
| 9   | Timeline     | Eyebrow and `h2`; five milestones on a horizontal rule with a dot each: year, then one line                                                                     | Vertical rule on the left                                              |
| 10  | Closing band | An inset rounded Nightfall card, forced dark: `h2` and a line on the left, outline "Contact us" and solid "See open roles" on the right                         | Stacked, buttons full width, solid first                               |
| —   | Footer       | Dark in both themes (`#130c1f`, forced dark): brand and tagline, three link groups, a base row with the copyright and legal links above a faint rule            | Brand and tagline full width, link groups two across, base row stacked |

Between `md` and `lg`: numbers stay four across, values go two by two, the carousel shows two a page, the
team three across (six people), the timeline stays horizontal.

Text sizes, as nearest styles: hero `h1` `3xl` rising to `5xl` at `md`; section `h2` `2xl` rising to `3xl`;
stat values `3xl` rising to `4xl`; the quote `xl` rising to `2xl`; body `md`; captions and meta `xs` or `sm`.
Eyebrows are `xs`, semibold, uppercase, tracked, `fg.subtle`.

**The top bar on this page.** At the top it is clear: no background, no border, white brand, links and
outline button over the gradient. Once the hero has scrolled out from under it, it is the solid bar the blog
has (surface background, bottom border) with a soft shadow, in the host theme. It stays at the top of the
viewport throughout. On phones the links and the Sign in button are replaced by one menu button.

**The phone menu.** A drawer from the end edge over a dimmed page: a "Menu" title and a close button, the
links stacked (the current page marked), and at the foot, pinned, a solid "See open roles" above an outline
"Sign in", both full width.

**Themes.** The hero, the closing band, the footer and the clear bar look the same in both host themes.
Everything between follows the host theme, as the playback's dark capture shows.

## Behaviour

- **Overlay header.** The bar is clear while a marked hero's content is under it and solid otherwise. The
  line that counts is the end of the hero's content (below its buttons), not the hero's lower edge: the
  hero's bottom padding, where the numbers cards overlap it, is excluded, so the clear bar's white text never
  sits over a light card. With no marked hero in `main` the bar is solid from the first paint. The first paint of a page with a hero, before any script runs, is the clear bar. The change is
  a short colour transition, skipped under `prefers-reduced-motion`. The skip link, the brand link, every nav
  link and the button keep a visible focus ring in both states.
- **Sticky header.** `sticky` keeps the solid bar at the top and adds the shadow once the page has scrolled.
  In-page targets (`#story`, the skip link's `#main`) are not hidden under the bar (`scroll-margin-top`).
- **Phone menu.** Below `md`, a layout with nav links or menu actions shows a menu button at the end of the
  bar. It opens a modal drawer (focus trapped, page inert, Escape and the backdrop close it, focus returns to
  the button). Activating a link closes the drawer and navigates. If the viewport grows to `md` while it is
  open, it closes. The drawer holds the links, then the menu actions. A layout with neither shows no button.
  The `search` slot stays where it is: hidden below `md`, never in the drawer.
- **"Read our story"** is a link to `#story`; it scrolls the story section into view below the bar and moves
  focus to it. **"See open roles"** and **"Contact us"** are links to hrefs the host passes.
- **Carousel.** Previous and next move one page; they are disabled at the ends (no loop). Dots show the page
  and can be activated. Arrow keys move it when it has focus; it can be swiped. No autoplay. Slides per page:
  three from `lg`, two from `md`, one below. There is no hydration warning and no visible jump on first
  paint at desktop width.
- **Empty content.** A section whose data is absent or an empty list is not rendered, heading included. The
  hero is required. With no `careersHref` or `contactHref` the matching button is not rendered; the closing
  band with neither is not rendered.
- **Images.** A person or a slide may carry `{ src, alt }`; then the image fills the tile in place of the
  gradient. A gradient tile's initials are decorative (the name is beside it); a photo slide's caption is its
  text alternative.
- **Footer.** Link groups are lists inside one navigation landmark named "Footer"; the legal links are a
  second list in the base row. Groups with no links are not rendered.
- **Headings and names.** The numbers are a description list with an accessible name (`stats.label`,
  visually hidden, "Kemo in numbers" in the demo); the logos are a list named by their visible label; the
  quote is a `figure`. None of the three has a heading.
- **Logo.** The layout cannot recolour a host's `logo` node, so a logo used with the overlay header must
  draw in the current text colour to read in both states. The guide says so.

## Components and API

Names are fixed; a prop not listed is the builder's to add if a section needs it. All are exported from the
`@kemo/ui` root with their prop types.

**`SiteLayout` (changed; every addition optional, and without them a page renders as today except for the
phone menu)**

| Prop          | Type                                                    | Meaning                                                                                                    |
| ------------- | ------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| `header`      | `'static' \| 'sticky' \| 'overlay'`, default `'static'` | `static` is today's bar. `sticky` and `overlay` as under Behaviour. Ignored when `content="fill"`          |
| `menuActions` | `ReactNode`                                             | The foot of the phone menu                                                                                 |
| `actionsFrom` | `'base' \| 'md'`, default `'base'`                      | The width from which `actions` show in the bar. About uses `md` and repeats what it needs in `menuActions` |
| `footerNav`   | `SiteFooterGroup[]` (`{ title, links: SiteNavItem[] }`) | When it has a group with links, the footer is the columned one                                             |
| `tagline`     | `string`                                                | Under the brand in the columned footer                                                                     |
| `legal`       | `SiteNavItem[]`                                         | The base row's links                                                                                       |
| `footerTone`  | `'plain' \| 'dark'`, default `'plain'`                  | `dark` is the forced-dark Nightfall footer; `plain` follows the theme                                      |
| `contained`   | `boolean`, default `false`                              | Centres the inner row of the header and footer in the same 72rem container the marketing sections use      |

The existing `footer` node moves into the columned footer's base row when both are given. `SiteChrome` is a
new exported type: the `SiteLayout` props a site passes to every page (`logo`, `brand`, `indexHref`, `nav`,
`navLabel`, `actions`, `menuActions`, `footerNav`, `tagline`, `legal`, `footerTone`, `contained`, `year`,
`linkComponent`). The hero marks itself for the overlay header; how (an attribute the layout looks for, a
context) is left to the builder, but a page author writes nothing beyond `header="overlay"` and a `Hero`.

**`components/marketing` (new)**

| Component        | Props (content)                                                                                                        | Notes                                                                                                   |
| ---------------- | ---------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| `Hero`           | `eyebrow?`, `title`, `lede?`, `actions?`, `tone?: 'night' \| 'plain'` (default `night`), `align?: 'center' \| 'start'` | Renders the `h1`. `night` is the gradient, forced dark, padded to clear an overlay bar                  |
| `StatsBand`      | `label`, `items: { value, label }[]`, `overlap?: boolean`                                                              | A description list named by `label` (visually hidden). `overlap` pulls it up over the section before it |
| `LogoCloud`      | `label`, `logos: { name, src? }[]`                                                                                     | A list; a logo without `src` is its name as a muted wordmark                                            |
| `SectionHeading` | `eyebrow?`, `title`, `description?`, `actions?`, `align?`, `id?`                                                       | Renders the `h2`. Used by every section below                                                           |
| `MediaSplit`     | `eyebrow?`, `title`, `children`, `media`, `reverse?`, `id?`                                                            | Text beside a media node; the story                                                                     |
| `FeatureGrid`    | `items: { icon?, title, description }[]`, `columns?: 2 \| 3 \| 4`                                                      | A list of cards                                                                                         |
| `MediaCarousel`  | `label`, `slides: { cover, caption }[]`, heading props                                                                 | On Park's `Carousel`, composed per `docs/park-ui.md`                                                    |
| `TeamGrid`       | `people: { name, role, location?, initials?, cover?, image? }[]`                                                       | A list. `cover` is a `BlogCover` preset (1–6); without one it is picked from the name, stably           |
| `Testimonial`    | `quote`, `name`, `role?`, `avatar?`                                                                                    | A `figure` with a `blockquote` and `figcaption`                                                         |
| `Timeline`       | `items: { label, text }[]`                                                                                             | An ordered list; horizontal from `md`, vertical below                                                   |
| `CtaBand`        | `title`, `description?`, `actions?`, `tone?: 'night' \| 'plain'`                                                       | Renders an `h2`                                                                                         |

`MarketingSection` (the centred container with the section spacing) is exported too, so a host can place its
own block between two of these. Buttons inside `actions` are `LinkButton`s the page passes; the sections do
not take hrefs themselves.

**`pages/about` (new)**

`AboutPage({ chrome, content, careersHref?, contactHref?, storyId? })`. `chrome` is a `SiteChrome`. `content`
is an `AboutContent`: `hero` (`eyebrow`, `title`, `lede`), `stats` (`label`, `items`), `logos` (`label`, `items`), `story`
(`eyebrow`, `title`, `paragraphs: ReactNode[]`, `cover`, `caption`), `values` (`eyebrow`, `title`, `items`),
`life` (`eyebrow`, `title`, `slides`), `team` (`eyebrow`, `title`, `description`, `people`), `testimonial`,
`timeline` (`eyebrow`, `title`, `items`), `cta` (`title`, `description`). Every key but `hero` is optional.
The page sets `header="overlay"` itself; the rest of the chrome is the host's. The button labels ("See open
roles", "Read our story", "Contact us") are defaults in a `content.ts`, overridable through an optional
`labels` prop, as the other families do.

**Theme.** One new colour token for the dark footer's background (`#130c1f`), defined beside `canvas` in
`packages/ui/panda.config.ts`. No new gradient: the hero and the closing band use `gradients.auth`.

## Preview

- `/about` renders `AboutPage` with mock content from `apps/preview/src/lib/mock-about.tsx`: the copy in the
  playback mockup, word for word; the team reuses the blog mock's authors (Priya Raman, Dan Okafor, Mei
  Tanaka, Ana Souza) and adds Luis Ferreira, Noor Haddad, Ifeoma Chukwu and Sven Olsen; the Life at Kemo
  carousel has six slides, so it has two pages at desktop width.
- `apps/preview/src/lib/site-chrome.tsx` holds the one `SiteChrome` for the preview's company site: brand
  "Kemo", the nav, the footer groups, tagline, legal links (`#privacy`, `#terms`, as the other demos use),
  `footerTone="dark"`, `contained`, `year={2026}`, Next's `Link`. `actions` is an outline "Sign in" to
  `/login` with `actionsFrom="md"`; `menuActions` is "See open roles" above "Sign in". Its logo is the
  preview's `BrandMark` with a new tone that follows the text colour (the square in the current colour, the
  letter in the colour behind it), so it is white on the clear bar and the dark footer and black or white on
  the solid bar. `BrandMark`'s default stays the grey square, so no other demo changes.
- `SiteFrame` and the two standalone starters keep their own nav and one-row footer. They change only below
  `md`, where they gain the menu button like every `SiteLayout` with nav links.
- The preview panel's trigger is hidden while a modal layer (a dialog or drawer) is open, so it no longer
  covers the last button of a modal's footer, here the phone menu's "Sign in". This closes known issue K2.
- The preview panel gains an "About" entry; the home page's list of pages gains it wherever that list lives.
- Gallery family `about`, guide `docs/about-page.md`: the page at 1440 in both themes; the bar after
  scrolling (a viewport-only capture); the page at 375; the phone menu open at 375 (viewport-only). The
  gallery's shot type gains two optional fields for this: `viewport` (default 1440 by 900) and `fullPage`
  (default `true`); the README marks phone and viewport-only shots.
- Guide `docs/about-page.md` in the shape of the other family guides; `docs/shared-pieces.md` gains the
  `SiteLayout` props and the marketing sections; README table and roadmap rows. Known issue L6 is reworded
  to what is left (the `search` slot is hidden below `md`; the forum's index pages render their own field,
  its topic and composer pages have none); K2 is deleted.

## Tests

- **Unit (library).** Each marketing component: its landmark or list semantics, its heading level, that an
  empty list renders nothing, that an image replaces the gradient. `SiteLayout`: the three header modes; the
  menu button present only with something to show and only below `md`; the drawer's content and order; a
  link closes it; `actionsFrom`; no `search` in the drawer; columned and one-row footers; `footer` node in
  the base row; `contained`. `AboutPage`: one `h1`; the six `h2`s in order; the named numbers list; omitted
  sections; omitted buttons. `BlogLayout` and `ForumLayout`: unchanged at desktop width; the menu button
  below `md`.
- **Static extraction.** `panda-manifest.test.ts` rows for any marketing component that forwards a recipe
  variant.
- **Public surface.** The new value and type names in the two guard tests.
- **E2E (`apps/preview/e2e/about.spec.ts`, with `guardErrors`, `hydrated`, `open`).** `/about` answers 200
  with one `h1` and no console errors; no horizontal scroll at 375 and at 768; the bar is clear at the top and
  solid after scrolling past the hero, and clear again at the top (computed background), in both themes; the
  footer's background is the same in both themes while a values card's is not; the phone menu: opens, holds
  the links and both actions, Escape closes it and focus returns, a link navigates and it is closed on the
  next page, growing the viewport closes it; "Read our story" brings the story heading into view below the
  bar; the carousel: next and previous, disabled ends, a dot, an arrow key; the hero buttons carry the
  careers and contact hrefs; with the phone menu open, the preview panel's trigger is not shown and "Sign in"
  can be clicked. Blog, forum and the standalone starters: at 375 the menu button opens a drawer holding the
  nav links, and no page scrolls sideways (the existing 375 px checks on all twelve forum routes still pass).
- **Pages export (`apps/preview/e2e-pages`).** `/about/` loads under the base path with no error, its
  current nav link is marked, and "Read our story" lands on the story.
- **Visual.** A same-day baseline of the blog, forum and standalone-starter captures at 1440: all
  byte-identical.

## Decisions (owner)

1. **One layout: B, the Nightfall showcase** (2026-12-06, first mockup screen). This overrides the roadmap's
   "two or three layouts" for About; Contact, Careers and Pricing keep theirs until their own sessions.
2. **The top bar is clear over the hero and solid after it.**
3. **The phone menu is a drawer from the side.**
4. **The footer is dark columns in both themes.**
5. **The playback is approved as shown,** including the added story section, the section order, the
   carousel's three, two and one slides a page, the phone footer's two-across link groups, and eight people
   with no "all 38" link.

## Our calls

1. The page is about Kemo, the fictional company behind the console demos, and the blog mock's authors are
   on the team.
2. About, Careers, Contact and Pricing share one chrome in the preview (`site-chrome.tsx`). The blog, the
   forum and the two standalone starters keep their own top bars and one-row footers; the starters' three
   links are what two existing tests assert, and they are the bare-layout example.
3. **The preview's nav and footer list only pages that exist.** Today: nav About, Blog, Community (the
   forum); footer groups Product (Console, Components), Company (About, Blog), Support (FAQ, Community). Each
   later family adds its own entries when it lands, as the console side nav does. The mockup's Careers,
   Pricing, Contact, Docs and Status entries are not rendered until then.
4. **"See open roles" and "Contact us" link to `/careers` and `/contact`,** which do not exist until the next
   two phases; until then they reach the preview's 404 page. A known-issues row records it and is deleted
   when the second of the two lands.
5. Every `SiteLayout` with nav links gets the phone menu, the blog, forum and starters included, because
   their links are unreachable on phones today (L6). On the blog and forum the top-bar actions stay in the
   bar. **If the forum's bar no longer fits 375 px with the menu button** (Sign in, the primary action and
   the button, on the two variations with long labels), its Sign in button shows from `sm` and is repeated
   in the drawer's foot; the primary action always stays in the bar.
6. The `search` slot does not move into the drawer. Three forum pages already show their own field on
   phones and share its input ref with the bar's, so a copy in the drawer would steal it. The forum's topic
   and composer pages stay without search on phones, as today.
7. Sticky, overlay, the columned footer, the dark tone and `contained` are opt-in props. Nothing about the
   blog or forum changes at desktop width.
8. `contained` exists because the mockup's bar and sections share one left edge; without it the bar's brand
   sits at the viewport gutter while the sections are centred, which shows on wide screens.
9. `AboutPage` renders its own `SiteLayout`, as the blog and forum pages do. (The roadmap's shell-free bodies
   are for families that mount in either shell; About is a standalone family.)
10. Portrait tiles reuse `BlogCover`'s six gradient presets with initials; a host passes `image` for a photo.
11. The overlay bar turns solid by the position of the hero's content, not by a scroll distance, so a short
    hero and a tall one both behave, and it is solid before the overlapping numbers cards reach it; with no
    hero it is solid, which is the safe failure.
12. The carousel does not loop and does not autoplay.
13. The marketing sections take content as props and action buttons as nodes; none of them takes an href or
    a `linkComponent`.
14. Gallery captures at 375 px and viewport-only captures are new (every capture so far is a full page at
    1440); the shot type gains `viewport` and `fullPage`.
15. The preview panel's trigger hides while a modal is open. The last review left this "for the owner to
    schedule"; the phone menu's pinned full-width buttons make it necessary now, and it is preview chrome.
16. The site chrome's brand mark follows the text colour; the grey mark stays everywhere else, so the blog
    and forum captures do not change.
17. "An `h2` per section" means the six sections that have a heading in the playback. The numbers, the logos
    and the quote have none; they are named as lists or a figure instead.

## Left to the builder

- How the hero tells the layout it is there, and how the layout watches it (an observer on a marked element
  is the obvious way).
- The carousel's slides-per-page mechanism, within "no hydration warning, no visible jump at desktop width".
- Icon choices for the four values, from `lucide-react`.
- Prop names beyond those listed, the file split inside `components/marketing`, and whether `Timeline` and
  `FeatureGrid` share a list primitive.
- The exact shadow, the transition's duration, and the spacing between sections, read from the playback.
- Whether the footer's group titles are headings or labelled lists, as long as the page's heading outline
  stays `h1`, then one `h2` per section.
