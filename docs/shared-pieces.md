# Shared pieces

Pieces that more than one page family uses live outside the families, in three places inside
`packages/ui/src`: `components/` (one folder per piece; most have an `index.ts`, but `host-link`,
`copy-link-button`, `tab-strip-scroller` and `blog-cover` do not), `layouts/` (page chrome) and
`lib/` (hooks and helpers). Everything below is exported from `@kemo/ui`. The blog, forum, Access,
Deployments and About pages are built from these pieces, and a page of your own can use them the same way. Every piece is presentational: data in through props, the host supplies the routes
(`linkComponent`), the clock and what happens on an action.

## `components/`

| Export                                              | What it is for                                                                                                                                                                                                                                                                          |
| --------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `LinkButton`                                        | A link styled as a button. Props: Park `Button` props (not `asChild`, `disabled`, `loading` or `type`), `href`, `linkComponent`, and the anchor's `target`, `rel` and `download`. Without a host link it is a bare `<a>`                                                                |
| `ActionButton`, `ButtonAction`                      | A `LinkButton` when `action.href` is set, otherwise a button that calls `action.onSelect`. Props: `action` (`{ label, href?, onSelect? }`), `linkComponent`, `target`, `rel` and `download` (the link only), the rest as Park `Button` (`disabled` and `loading` reach the button only) |
| `RouteTabs`, `RouteTab`                             | Tabs with one link per tab, so each has its own URL. Props: `tabs` (`{ id, label }[]`), `activeTab`, `tabHref(id)`, `linkComponent`, `children` (the active tab's content). The strip scrolls sideways when it does not fit                                                             |
| `Crumbs`, `CrumbsProps`                             | A breadcrumb trail. Props: `items` (`{ label, href? }[]`), `linkComponent`, `currentIsLast` (default true; false makes a trail of ancestors only), `wrap`                                                                                                                               |
| `StatusBadge`                                       | The status next to a resource's name: a subtle badge with a dot and the word. Props: `tone` (`good`, `warning`, `critical`, `off`), `label`                                                                                                                                             |
| `DetailShell`                                       | A detail page: `Crumbs`, the `h1` with an optional badge, a context line, actions and `RouteTabs`. Props: `breadcrumb`, `title`, `badge`, `context`, `actions`, `tabs`, `activeTab`, `tabHref`, `linkComponent`, `children`                                                             |
| `Pager`, `usePager`                                 | Numbered paging, rendered only when `total` exceeds `pageSize`. `Pager` props: `page`, `pageSize`, `total`, `onPageChange`, `label`. `usePager(total, pageSize, resetKey)` returns `{ page, setPage, pageCount, range }` and returns to page one when `resetKey` changes                |
| `SearchField`, `SearchBinding`                      | A search form. Props: `binding` (`{ value, onChange, onSubmit, inputRef? }`, which the host maps from `useSearchQuery`'s result, as in the example below), `placeholder`, `size` (`sm`, or `lg` with a Search button), `label`                                                          |
| `ListStatus`                                        | A visually hidden live region that announces how many rows a list shows. Props: `count` (null announces nothing), `noun`, `singular`, `empty`. Render it once, unconditionally                                                                                                          |
| `FilterChips`                                       | A row of toggle buttons that picks one option. Props: `label`, `options` (`{ id, label }[]`), `value`, `onChange`, `size` (`xs`, `sm`), `wrap` (default true)                                                                                                                           |
| `UserAvatar`                                        | An avatar with an initials fallback. Props: `user` (`{ name, avatarSrc? }`), `size` (`xs`, `sm`, `md`)                                                                                                                                                                                  |
| `RelativeTime`                                      | A `<time>` element with relative text (`just now`, `N min ago`, `N h ago`, `yesterday`, `N days ago`, then the date) and the absolute time as its title. Props: `iso`, `now`, `prefix`                                                                                                  |
| `ReactionPills`                                     | Reaction counts as pills; buttons with an add menu when `onReact` is given, plain spans otherwise. Props: `reactions`, `onReact(emoji)` (returns a Promise), `addable` (default true), `showEmpty` (default false)                                                                      |
| `Prose`, `ProseBlock`, `CoverSpec`                  | Typed content blocks (paragraphs, headings, lists, quotes, callouts, stats and the rest) as article text. Props: `blocks`, `size` (`md`, `sm`). `BlogProse` is the same component under its old name                                                                                    |
| `OnThisPage`                                        | A section index with in-page links; the section the reader is in is `aria-current="location"`. Props: `items` (`{ id, text, level, suffix? }[]`)                                                                                                                                        |
| `EntityDialog`, `ConfirmDialog` and the form fields | The dialogs and form parts of the Access and Deployments pages. Already shared before this phase; see [Access page and DataTable](access-page.md)                                                                                                                                       |

### Marketing sections (`components/marketing`)

The bands of a public marketing page, first used by the [About page](about-page.md). Each takes its
content as props and its buttons as nodes (`actions`); none takes an href or a `linkComponent`. A
section given an empty list renders nothing. `StatsBand`, `LogoCloud`, `MediaSplit`,
`MediaCarousel` and `CtaBand` are whole sections in their own `MarketingSection`; `SectionHeading`,
`FeatureGrid`, `TeamGrid`, `Testimonial` and `Timeline` are blocks a page puts in one; `Hero` runs
the full width.

| Export                                                      | What it is for                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| ----------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `MarketingSection`, `MarketingSectionProps`                 | The `section` every band sits in: centred at 72rem, gutters `4` below `md` and `7` from `md`, and `12` of space above it (`16` from `md`). Props: a `section`'s, and style props, which override those defaults                                                                                                                                                                                                                                                                                               |
| `Hero`, `HeroProps`                                         | The page opener with the page's `h1`, full width, and, on night only, the `SiteHeroEnd` marker after its content. Props: `eyebrow`, `title`, `lede`, `actions` (a row from `md`, stacked full width below), `tone` (`night`, the default: the Nightfall gradient, forced dark; or `plain`, which renders no marker, so an overlay bar over it stays solid), `align` (`center` or `start`), `overlap` (a deep bottom padding for a `StatsBand` pulled up over it). Its top padding adds `--site-header-offset` |
| `StatsBand`, `StatsBandProps`, `StatsBandItem`              | Key numbers as cards in a description list named by a visually hidden `label`: four across from `md`, two below. Props: `label`, `items` (`{ value, label }[]`), `overlap` (pulls the band up over the section before it)                                                                                                                                                                                                                                                                                     |
| `LogoCloud`, `LogoCloudProps`, `LogoCloudItem`              | A list of logos named by its visible, centred eyebrow: spread across the row from `md`, wrapping to another row when they do not fit, three across below. Props: `label`, `logos` (`{ name, src? }[]`; without `src` the name is a muted wordmark)                                                                                                                                                                                                                                                            |
| `SectionHeading`, `SectionHeadingProps`                     | A section's eyebrow, `h2` and line, with actions at the end of the row. Props: `eyebrow`, `title`, `description`, `actions`, `align` (`start` or `center`), `wrap` (default `true`; `false` keeps the actions on the title's row at every width, the text narrowing instead), `id` (on the `h2`)                                                                                                                                                                                                              |
| `MediaSplit`, `MediaSplitProps`                             | A text column beside a media node from `md`, stacked below with the text first; the section is focusable, so a hash link to its `id` moves focus there. Props: `id`, `eyebrow`, `title`, `children`, `media`, `reverse` (the media first from `md`)                                                                                                                                                                                                                                                           |
| `FeatureGrid`, `FeatureGridProps`, `FeatureGridItem`        | A list of cards with an icon tile, a title and a line: one column below `md`, two from `md`, `columns` from `lg`. Props: `items` (`{ icon?, title, description }[]`), `columns` (`2`, `3` or `4`; default `4`)                                                                                                                                                                                                                                                                                                |
| `MediaCarousel`, `MediaCarouselProps`, `MediaCarouselSlide` | Park's `Carousel` composed into a section: an eyebrow and `h2` with "Previous slides" and "Next slides" at the end of the row, covers with captions three a page from `lg`, two from `md`, one below, and a dot per page. No loop, no autoplay. Props: `id`, `label` (the carousel's name), `eyebrow`, `title`, `slides` (`{ cover, caption }[]`)                                                                                                                                                             |
| `TeamGrid`, `TeamGridProps`, `TeamPerson`                   | A list of portrait tiles (a gradient with initials, or a photo), the name and "role · location", everyone at every width. Props: `people` (`{ name, role, location?, initials?, cover?, image? }[]`; `cover` is a `BlogCover` preset, picked stably from the name when absent), `trim` (default `false`; shows the first six from `md` to `lg` and the first four below `md`, as the About page does)                                                                                                         |
| `Testimonial`, `TestimonialProps`                           | One quote card, a `figure` with a `blockquote` and a `figcaption`. Props: `quote`, `name`, `role`, `avatar` (any node)                                                                                                                                                                                                                                                                                                                                                                                        |
| `Timeline`, `TimelineProps`, `TimelineItem`                 | An ordered list of milestones on a rule with a dot each: horizontal from `md`, vertical below. Props: `items` (`{ label, text }[]`)                                                                                                                                                                                                                                                                                                                                                                           |
| `CtaBand`, `CtaBandProps`                                   | The closing band: an inset card with an `h2`, a line and actions. Props: `title`, `description`, `actions` (secondary first, primary last; below `md` they stack in reverse, primary on top), `tone` (`night`, the default, forced dark on the gradient; or `plain`, a bordered surface)                                                                                                                                                                                                                      |

## `layouts/`

| Export        | What it is for                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| ------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `SiteLayout`  | The chrome of a site outside the console shell: skip link, top bar, `main` and footer. Props: `logo`, `brand`, `section`, `indexHref`, `nav` (`{ label, href, current? }[]`), `navLabel` (required), `search`, `actions`, `actionsFrom` (`base` or `md`; with `md` the actions box is hidden below `md`), `menuActions` (the foot of the phone menu: below `md`, when `nav` has items or `menuActions` is given, an "Open menu" button at the end of the bar opens a drawer titled "Menu" with the nav links stacked, the current one marked, and `menuActions` pinned at its foot, stacked full width; a link closes it, in the list or in the foot, and so does reaching `md`; `search` and `actions` never go in it), `footer`, `footerNav` (`SiteFooterGroup[]`, `{ title, links }`: with at least one group that has links the footer is columned: the brand over `tagline`, the groups as titled lists in one "Footer" navigation, then a base row with the year, `footer` and the `legal` list; the titles are not headings; groups without links are skipped), `tagline`, `legal` (`SiteNavItem[]`), `footerTone` (`plain`, or `dark`: forced dark in both themes over the `nightfall` colour; columned footer only), `year`, `linkComponent`, `compact` (tightens the top bar's gaps below `md` and hides the section label below `sm`), `header` (`static`, the default, is the bar in the flow; `sticky` pins it to the top with a shadow once the page scrolls; `overlay` pins it once its script has measured it, starts `main` under it, and keeps it clear and forced dark while the first `SiteHeroEnd` in `main` is below the bar's lower edge, solid otherwise; ignored when `content` is `fill`), `contained` (centres the header's and the footer's rows at 72rem with the same gutters), `content` (`page` or `fill`), `children`. `SiteChrome` is the `Pick` of these props a page takes to spread onto `SiteLayout` (`logo`, `brand`, `indexHref`, `nav`, `navLabel`, `actions`, `actionsFrom`, `menuActions`, `footerNav`, `tagline`, `legal`, `footerTone`, `contained`, `year`, `linkComponent`) |
| `SiteHeroEnd` | A zero-height, `aria-hidden` marker a hero renders after its content (below its buttons, above its bottom padding); `Hero` renders it on night only. Under `header="overlay"` the bar is clear while it is below the bar's lower edge. No props                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `AppShell`    | The console shell, see [Application shell and dashboard widgets](dashboard.md). It gained `content` (`page` or `fill`)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |

## `lib/`

| Export                                        | What it is for                                                                                                                                                                                                                                                    |
| --------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `useSearchQuery`                              | The search query of a list page. `useSearchQuery({ query?, defaultQuery?, onQueryChange? })` returns `{ input, setInput, query, commit, clear }`. Typing commits after 300 ms, Enter at once. Controlled whenever the `query` key is present, even as `undefined` |
| `formatCount`                                 | A number with thousands separators (`1,204`), the same in every locale                                                                                                                                                                                            |
| `relativeTime`, `absoluteTime`                | `relativeTime(iso, now)` gives `just now`, `N min ago`, `N h ago`, `yesterday`, `N days ago` and, from 30 days, the date, against a clock the host supplies; `absoluteTime(iso)` gives the full date for a tooltip                                                |
| `REACTION_EMOJI`, `Reaction`, `ReactionEmoji` | The five reaction emoji, and the shapes `ReactionPills` takes                                                                                                                                                                                                     |
| `useCurrentSection`                           | The id of the section in view, or the one the URL hash names. Behind `OnThisPage` and the FAQ index ([Status pages](status-pages.md))                                                                                                                             |

### Internal helpers

These are shared between modules inside `@kemo/ui` and are **not** exported. Do not import them from a host.

| Helper                                                                | Used by                                                                                                                                                                                                                                                                                                                               |
| --------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `HostLink` (`components/host-link`)                                   | Every piece that takes a `linkComponent`; renders it, or a bare `<a>`                                                                                                                                                                                                                                                                 |
| `CopyLinkButton` (`components/copy-link-button`)                      | The blog post pages and the forum's share button                                                                                                                                                                                                                                                                                      |
| `TabStripScroller` (`components/tab-strip-scroller`)                  | `RouteTabs`                                                                                                                                                                                                                                                                                                                           |
| `useReveal` (`lib/`)                                                  | The Editorial list and Journal index pages and the forum's Discussions feed                                                                                                                                                                                                                                                           |
| `useReaderPause` (`lib/`)                                             | The event stream widget, the Access overview and audit tabs and the resource events tab                                                                                                                                                                                                                                               |
| `formatDate` (`lib/format-date`)                                      | The blog's post meta, comments and Journal post page, and `lib/relative-time`                                                                                                                                                                                                                                                         |
| `SITE_MAX_W` (`layouts/site-layout/site-max-w`)                       | `SiteLayout`'s `contained` rows (the header's and the footer's), `MarketingSection` and `Hero`                                                                                                                                                                                                                                        |
| `Eyebrow` (`components/marketing/eyebrow`)                            | The small uppercase line above a heading in `Hero`, `LogoCloud`, `SectionHeading` (so `MediaCarousel` too) and `MediaSplit`                                                                                                                                                                                                           |
| `SectionTitle` (`components/marketing/section-title`)                 | The marketing sections' `h2` (`2xl`, `3xl` from `md`, semibold, tight): `SectionHeading` (so `MediaCarousel` too), `MediaSplit` and `CtaBand`                                                                                                                                                                                         |
| `nightBlock`, `NIGHT_MODE`, `nightText`, `nightOutline` (`lib/night`) | The night surface, written once: the forced-dark class, the Nightfall gradient, the text colour and the outline buttons' light border. `nightBlock` is the ready class of the night `Hero` and `CtaBand`; `SiteLayout`'s clear overlay bar takes `NIGHT_MODE` and the raw declarations, `nightOutline` inside its clear-look selector |
| `useHydrated` (`lib/use-hydrated`)                                    | `false` on the server and while hydrating, `true` after: `DataTable`'s and `MediaCarousel`'s first client render matches the server HTML                                                                                                                                                                                              |
| `CoverFigure` (`components/marketing/cover-figure`)                   | `MediaCarousel`'s slides and the About page's story: a cover with its caption over the lower edge                                                                                                                                                                                                                                     |
| `hashPreset` (`lib/cover-preset`)                                     | A stable gradient preset for a text: `BlogCover`'s for a post without one, `TeamGrid`'s for a person without one                                                                                                                                                                                                                      |

### Re-exported from Park and Ark

`createListCollection` and `Portal` (for `Select` and `Combobox`), the two value parsers `parseColor`
(for `ColorPicker`) and `parseDate` (for `DatePicker`), and the types of the values they make, `Color`
and `DateValue`, are exported from `@kemo/ui`, so a host never imports `@ark-ui/react`. Toasts are
Park's `Toaster` and `toaster`: the host mounts the `Toaster` once and fires toasts itself; library
pages never fire them.

## Using them

```tsx
const search = useSearchQuery({ query, onQueryChange: setQuery })
// `rows` is the host's list, already filtered by `search.query`.
const pager = usePager(rows.length, 10, search.query)
const pageRows = rows.slice((pager.page - 1) * 10, pager.page * 10)

<SearchField
  binding={{ value: search.input, onChange: search.setInput, onSubmit: search.commit }}
  placeholder="Search jobs"
/>
<ListStatus count={rows.length} noun="jobs" />
{pageRows.map((row) => <JobRow key={row.id} job={row} />)}
<Pager page={pager.page} pageSize={10} total={rows.length} onPageChange={pager.setPage} label="Jobs" />
```

A detail page is one component:

```tsx
<DetailShell
  breadcrumb={[{ label: 'Deployments', href: '/deployments' }, { label: 'checkout-api' }]}
  title="checkout-api"
  badge={<StatusBadge tone="good" label="Healthy" />}
  tabs={tabs}
  activeTab="overview"
  tabHref={(id) => `/deployments/checkout-api/${id}`}
  linkComponent={NextLink}
>
  {content}
</DetailShell>
```

## Notes

- `SiteLayout` renders its "Skip to content" link as the first child inside its header; the console
  shell renders its own before the header. In both, `main` is `id="main"` and focusable
  (`tabIndex={-1}`), as the skip link's target.
- A page using `Crumbs` names its breadcrumb navigation "Breadcrumb". The resource detail pages
  used Park's lower-case default, "breadcrumb", before.
- `LinkButton` uses a bare anchor when no `linkComponent` is given, because Park's `Link` classes
  would override the button's.
- `content="fill"` on either shell means the viewport's height, no padding and no footer, and `main`
  is a flex column: the page's root needs `flex="1" minH="0"` and its own padding and scrolling
  (`overflowY="auto"`). `content` is meant to be fixed per page, not toggled.
- `SiteLayout` never pads its content, in either mode, while `AppShell` pads it in page mode. A page
  body meant for either shell supplies its own gutter under `SiteLayout` (its header uses
  `px={{ base: '4', md: '7' }}`).
- `SiteLayout`'s header modes: the header carries `data-header` (`static`, `sticky` or `overlay`),
  `data-clear` while the overlay bar is clear, `data-measured` once script has measured the overlay
  bar, and `data-scrolled` once a pinned bar's page has scrolled. Under `sticky` and `overlay` the
  theme's global CSS (`packages/ui/panda.config.ts`, shipped in the preset) pads the document by
  the bar's height: `scroll-padding-top` on `html` while a `[data-header="sticky"]` or
  `[data-header="overlay"]` element is on the page, so hash targets, scripted `scrollIntoView` and
  focus scrolling stop below the bar. The bar's own content takes a scroll margin that moves its
  snap area down by the same height, so focus moving into the pinned bar does not scroll the page
  (Chrome would otherwise scroll by half a viewport). A `static` bar and the console shell are not
  matched. The layout's root sets `--site-header-offset` to the bar's height under `overlay` and to
  `0px` otherwise; a hero adds it to its top padding. Before script the overlay bar is clear when
  `main` holds a `SiteHeroEnd` (CSS `:has()`) and is not pinned (an unmeasured bar is
  `position: relative`, the same space in the flow), so it scrolls away with the hero; once script
  runs, the bar is pinned and the hero end's position decides, so a page opened at a hash below the
  hero ends solid (M3). The bar's background, border and shadow fade (200 ms, none under
  `prefers-reduced-motion`); its text colours switch at once (M4). An overlay page without a night
  hero paints a dark solid bar until script runs (M2), so `overlay` goes with a night `Hero`.
- `SiteLayout` is a server component with two client leaves, the bar (`SiteHeader`) and the phone
  menu (`SiteMenu`). With `nav` items or `menuActions` the phone menu renders links through
  `linkComponent`, so from a server component that prop must be able to cross into a client
  component: Next's `Link` can, a link component defined in a server file cannot (M13).
- The layout cannot recolour a host's `logo`, so a logo used with `header="overlay"` must draw in
  the current text colour (`currentColor`) to read on both the clear and the solid bar.

## Rules

- Shared modules never import from a page family (`pages/**`). A family may wrap a shared piece in a
  thin file under its old name.
- A piece with new behaviour is built with its first consumer, not ahead of it.
- A name that moves to a shared module leaves the family's barrel in the same change, so it is
  exported once. `BlogProse` is the only component alias kept; the type aliases kept are
  `BlogBlock`, `BlogCoverSpec`, `ForumReaction` and `ResourceStatusBadge`. `public-exports.test.ts`
  guards the value names and `public-types.test.ts` the type names.
- Variants are literal maps (`cva` or a conditional between literal values), so Panda can extract them.

## Not shared on purpose

These stay where they are; the reason for each is in [Known issues](known-issues.md) (L1 to L6).

- Three pager styles: the forum's shared `Pager`, `DataTable`'s own and the blog grid's.
- The blog's topic chips and avatars keep their own markup.
- `FaqIndex` stays in `pages/console`.
- The tone-to-colour switches in the widgets differ in properties and defaults.
- Five comment and reply renderers remain until a shared thread arrives with Marketplace.
- `SiteLayout`'s `search` slot has no phone counterpart: the menu holds the links and `menuActions` only.

## In the preview

`apps/preview/src/lib/panel-sections.ts` is the data the preview panel renders its route list from.
`apps/preview/src/components/site/site-frame.tsx` (`SiteFrame`) puts a `SiteLayout` around any page
content, as `ConsoleFrame` does for the console shell; `ConsoleFrame` takes the same `content` prop.
`apps/preview/src/lib/site-chrome.tsx` (`useSiteChrome`) is the `SiteChrome` of the preview's
company site, which the About page uses (see [About page](about-page.md)).
The starter routes `/blank/fill`, `/blank/site` and `/blank/site-fill` show the three shell modes.
`apps/preview/e2e/helpers.ts` holds the helpers every spec shares: `hydrated(page)`, `open(page,
path)` (goes there, then waits for hydration), `watchErrors(page)` and, for new specs,
`guardErrors(test)`, which fails each test of a `describe` on a console or page error the test did
not declare with `expect(text)`.
