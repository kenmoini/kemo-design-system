# Shared pieces

Pieces that more than one page family uses live outside the families, in three places inside
`packages/ui/src`: `components/` (one folder per piece, each with an `index.ts`), `layouts/` (page
chrome) and `lib/` (hooks and helpers). Everything below is exported from `@kemo/ui`. The blog,
forum, Access and Deployments pages are built from these pieces, and a page of your own can use them
the same way. Every piece is presentational: data in through props, the host supplies the routes
(`linkComponent`), the clock and what happens on an action.

## `components/`

| Export                                              | What it is for                                                                                                                                                                                                                                                           |
| --------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `LinkButton`                                        | A link styled as a button. Props: Park `Button` props (not `asChild`), `href`, `linkComponent`. Without a host link it is a bare `<a>`                                                                                                                                   |
| `ActionButton`, `ButtonAction`                      | A `LinkButton` when `action.href` is set, otherwise a button that calls `action.onSelect`. Props: `action` (`{ label, href?, onSelect? }`), `linkComponent`, the rest as Park `Button`                                                                                   |
| `RouteTabs`, `RouteTab`                             | Tabs with one link per tab, so each has its own URL. Props: `tabs` (`{ id, label }[]`), `activeTab`, `tabHref(id)`, `linkComponent`, `children` (the active tab's content). The strip scrolls sideways when it does not fit                                              |
| `Crumbs`                                            | A breadcrumb trail. Props: `items` (`{ label, href? }[]`), `linkComponent`, `currentIsLast` (default true; false makes a trail of ancestors only), `wrap`                                                                                                                |
| `StatusBadge`                                       | The status next to a resource's name: a subtle badge with a dot and the word. Props: `tone` (`good`, `warning`, `critical`, `off`), `label`                                                                                                                              |
| `DetailShell`                                       | A detail page: `Crumbs`, the `h1` with an optional badge, a context line, actions and `RouteTabs`. Props: `breadcrumb`, `title`, `badge`, `context`, `actions`, `tabs`, `activeTab`, `tabHref`, `linkComponent`, `children`                                              |
| `Pager`, `usePager`                                 | Numbered paging, rendered only when `total` exceeds `pageSize`. `Pager` props: `page`, `pageSize`, `total`, `onPageChange`, `label`. `usePager(total, pageSize, resetKey)` returns `{ page, setPage, pageCount, range }` and returns to page one when `resetKey` changes |
| `SearchField`, `SearchBinding`                      | A search form. Props: `binding` (`{ value, onChange, onSubmit, inputRef? }`, which `useSearchQuery` supplies), `placeholder`, `size` (`sm`, or `lg` with a Search button), `label`                                                                                       |
| `ListStatus`                                        | A visually hidden live region that announces how many rows a list shows. Props: `count` (null announces nothing), `noun`, `singular`, `empty`. Render it once, unconditionally                                                                                           |
| `FilterChips`                                       | A row of toggle buttons that picks one option. Props: `label`, `options` (`{ id, label }[]`), `value`, `onChange`, `size` (`xs`, `sm`), `wrap` (default true)                                                                                                            |
| `UserAvatar`                                        | An avatar with an initials fallback. Props: `user` (`{ name, avatarSrc? }`), `size` (`xs`, `sm`, `md`)                                                                                                                                                                   |
| `RelativeTime`                                      | A `<time>` element with "3h ago" text and the absolute time as its title. Props: `iso`, `now`, `prefix`                                                                                                                                                                  |
| `ReactionPills`                                     | Reaction counts as pills; buttons with an add menu when `onReact` is given, plain spans otherwise. Props: `reactions`, `onReact(emoji)`, `addable` (default true), `showEmpty` (default false)                                                                           |
| `Prose`, `ProseBlock`, `CoverSpec`                  | Typed content blocks (paragraphs, headings, lists, quotes, callouts, stats and the rest) as article text. Props: `blocks`, `size` (`md`, `sm`). `BlogProse` is the same component under its old name                                                                     |
| `OnThisPage`                                        | A section index with in-page links; the section the reader is in is `aria-current="location"`. Props: `items` (`{ id, text, level, suffix? }[]`)                                                                                                                         |
| `EntityDialog`, `ConfirmDialog` and the form fields | The dialogs and form parts of the Access and Deployments pages. Already shared before this phase; see [Access page and DataTable](access-page.md)                                                                                                                        |

## `layouts/`

| Export       | What it is for                                                                                                                                                                                                                                                                                                                           |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `SiteLayout` | The chrome of a site outside the console shell: skip link, top bar, `main` and footer. Props: `logo`, `brand`, `section`, `indexHref`, `nav` (`{ label, href, current? }[]`), `navLabel`, `search`, `actions`, `footer`, `year`, `linkComponent`, `compact` (tighter top bar on small screens), `content` (`page` or `fill`), `children` |
| `AppShell`   | The console shell, see [Application shell and dashboard widgets](dashboard.md). It gained `content` (`page` or `fill`)                                                                                                                                                                                                                   |

## `lib/`

| Export                                        | What it is for                                                                                                                                                                                                                          |
| --------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `useSearchQuery`                              | The search query of a list page. `useSearchQuery({ query?, defaultQuery?, onQueryChange? })` returns `{ input, setInput, query, commit, clear }`. Typing commits after 300 ms, Enter at once. Controlled exactly when `query` is passed |
| `formatCount`                                 | A number with thousands separators (`1,204`), the same in every locale                                                                                                                                                                  |
| `relativeTime`, `absoluteTime`                | `relativeTime(iso, now)` gives "3h ago" against a clock the host supplies; `absoluteTime(iso)` gives the full date for a tooltip                                                                                                        |
| `REACTION_EMOJI`, `Reaction`, `ReactionEmoji` | The five reaction emoji, and the shapes `ReactionPills` takes                                                                                                                                                                           |
| `useCurrentSection`                           | The id of the section in view, or the one the URL hash names. Behind `OnThisPage` and the FAQ index ([Status pages](status-pages.md))                                                                                                   |

### Internal helpers

These are shared between modules inside `@kemo/ui` and are **not** exported. Do not import them from a host.

| Helper                                               | Used by                                                               |
| ---------------------------------------------------- | --------------------------------------------------------------------- |
| `HostLink` (`components/host-link`)                  | Every piece that takes a `linkComponent`; renders it, or a bare `<a>` |
| `CopyLinkButton` (`components/copy-link-button`)     | The blog post pages and the forum's share button                      |
| `TabStripScroller` (`components/tab-strip-scroller`) | `RouteTabs`                                                           |
| `useReveal`, `useReaderPause` (`lib/`)               | The blog index pages and the event stream widget                      |
| `formatDate` (`lib/format-date`)                     | The blog's post meta, comments and Journal post page                  |

## Using them

```tsx
const search = useSearchQuery({ query, onQueryChange: setQuery })
const pager = usePager(rows.length, 10, search.query)

<SearchField
  binding={{ value: search.input, onChange: search.setInput, onSubmit: search.commit }}
  placeholder="Search jobs"
/>
<ListStatus count={rows.length} noun="jobs" />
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
  shell renders its own before the header. In both, `main` is `id="main"`.
- `SiteLayout` keys its nav items by `href`, so each item needs a distinct `href`.
- A page using `Crumbs` names its breadcrumb navigation "Breadcrumb". The resource detail pages
  used Park's lower-case default, "breadcrumb", before.
- `LinkButton` uses a bare anchor when no `linkComponent` is given, because Park's `Link` classes
  would override the button's.
- `content="fill"` on either shell means no padding, the viewport's height and no footer: the page
  supplies its own padding and scrolling. `content` is meant to be fixed per page, not toggled.

## Rules

- Shared modules never import from a page family (`pages/**`). A family may wrap a shared piece in a
  thin file under its old name.
- A piece with new behaviour is built with its first consumer, not ahead of it.
- A name that moves to a shared module leaves the family's barrel in the same change, so it is
  exported once. `BlogProse` is the only alias kept, and `public-exports.test.ts` guards the list.
- Variants are literal maps (`cva` or a conditional between literal values), so Panda can extract them.

## Not shared on purpose

These stay where they are; the reason for each is in [Known issues](known-issues.md) (L1 to L6).

- Three pager styles: the forum's shared `Pager`, `DataTable`'s own and the blog grid's.
- The blog's topic chips and avatars keep their own markup.
- `FaqIndex` stays in `pages/console`.
- The tone-to-colour switches in the widgets differ in properties and defaults.
- Five comment and reply renderers remain until a shared thread arrives with Marketplace.
- `SiteLayout` has no mobile menu yet; the About page adds it.

## In the preview

`apps/preview/src/lib/panel-sections.ts` is the data the preview panel renders its route list from.
`apps/preview/src/components/site/site-frame.tsx` (`SiteFrame`) puts a `SiteLayout` around any page
content, as `ConsoleFrame` does for the console shell; `ConsoleFrame` takes the same `content` prop.
The starter routes `/blank/fill`, `/blank/site` and `/blank/site-fill` show the three shell modes.
`apps/preview/e2e/helpers.ts` holds the helpers every spec shares: `hydrated(page)`, `open(page,
path)` (goes there, then waits for hydration) and `watchErrors(page)`.
