# About page

A company About page, presentational like the other families: what the page says comes in as data
(`AboutContent`), and the host supplies the site chrome (`SiteChrome`, which carries
`linkComponent`) and the two hrefs the buttons lead to. It is the first marketing page. It sits
outside the console shell in `SiteLayout` with the overlay header: the top bar is clear over a
Nightfall hero and solid once the hero has scrolled out from under it. There is one layout, ten sections from the hero to a closing
band, each built from a shared marketing section (`components/marketing`) that a page of your own
can arrange the same way.

Screenshots: [gallery](gallery/README.md#about-page).

| #   | Section      | `content` key | Built from                                  | Rendered when                                           |
| --- | ------------ | ------------- | ------------------------------------------- | ------------------------------------------------------- |
| 1   | Hero         | `hero`        | `Hero` (night)                              | Always                                                  |
| 2   | Numbers      | `stats`       | `StatsBand` with `overlap`                  | `stats.items` has an item                               |
| 3   | Logos        | `logos`       | `LogoCloud`                                 | `logos.items` has an item                               |
| 4   | Story        | `story`       | `MediaSplit` with the cover beside it       | `story.paragraphs` has an item                          |
| 5   | Values       | `values`      | `SectionHeading` and `FeatureGrid`          | `values.items` has an item                              |
| 6   | Life         | `life`        | `MediaCarousel`                             | `life.slides` has an item                               |
| 7   | Team         | `team`        | `SectionHeading` and `TeamGrid` with `trim` | `team.people` has an item                               |
| 8   | Quote        | `testimonial` | `Testimonial`                               | `testimonial` is given                                  |
| 9   | Timeline     | `timeline`    | `SectionHeading` and `Timeline`             | `timeline.items` has an item                            |
| 10  | Closing band | `cta`         | `CtaBand` (night)                           | `cta` is given and so is `careersHref` or `contactHref` |

Exports from `@kenmoini/ui`: `AboutPage`, `aboutLabels` (the three button labels) and the types
`AboutPageProps`, `AboutContent` and `AboutLabels`; the twelve marketing sections in the table
below with their prop types and the item types `StatsBandItem`, `LogoCloudItem`, `FeatureGridItem`,
`MediaCarouselSlide`, `TeamPerson` and `TimelineItem`; and from the site layout `SiteHeroEnd` and
the types `SiteChrome` and `SiteFooterGroup` (see [Shared pieces](shared-pieces.md) for
`SiteLayout`'s props).

## The page

```tsx
<AboutPage
  chrome={chrome} // SiteChrome, spread onto SiteLayout
  content={content} // AboutContent
  careersHref="/careers" // "See open roles"; without it neither of those buttons renders
  contactHref="/contact" // "Contact us"; without it that button does not render
  storyId="story" // the default: the story section's id, and the hero's link to it
  labels={{ openRoles: 'Join us' }} // any of aboutLabels: openRoles, story, contact
/>
```

| Prop          | Type                      | Meaning                                                                                                                                                        |
| ------------- | ------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `chrome`      | `SiteChrome`              | The site's top bar and footer (below). The page spreads it onto `SiteLayout` and sets `header="overlay"` after it, so the page's bar is always the overlay one |
| `content`     | `AboutContent`            | Everything the page says (below)                                                                                                                               |
| `careersHref` | `string`, optional        | Where "See open roles" goes, in the hero and in the closing band                                                                                               |
| `contactHref` | `string`, optional        | Where "Contact us" goes, in the closing band                                                                                                                   |
| `storyId`     | `string`, default `story` | The story section's `id`; "Read our story" links to `#{storyId}`                                                                                               |
| `labels`      | `Partial<AboutLabels>`    | Overrides the labels in `aboutLabels`: `openRoles` ("See open roles"), `story` ("Read our story"), `contact` ("Contact us"), each on its own                   |

The content model (`packages/ui/src/pages/about/types.ts`); every key but `hero` is optional:

```ts
interface AboutContent {
  hero: { eyebrow?: string; title: string; lede?: string } // title is the page's one h1
  stats?: { label: string; items: StatsBandItem[] } // label names the numbers list; not shown
  logos?: { label: string; items: LogoCloudItem[] } // label is the visible line that names the list
  story?: {
    eyebrow?: string
    title: string
    paragraphs: ReactNode[] // one <p> each
    cover: BlogCoverSpec // { preset: 1 | 2 | 3 | 4 | 5 | 6 } or a photo, { src, alt }
    caption?: string // over the cover's lower edge; it names the figure
  }
  values?: { eyebrow?: string; title: string; items: FeatureGridItem[] }
  // label names the carousel; not shown
  life?: { eyebrow?: string; title: string; label: string; slides: MediaCarouselSlide[] }
  team?: { eyebrow?: string; title: string; description?: string; people: TeamPerson[] }
  testimonial?: TestimonialProps // { quote, name, role?, avatar? }
  timeline?: { eyebrow?: string; title: string; items: TimelineItem[] }
  cta?: { title: string; description?: string }
}
interface StatsBandItem {
  value: string // "4,200"
  label: string // "Teams on Kemo"
}
interface LogoCloudItem {
  name: string
  src?: string // an image, whose alt text is the name; without it the name is a muted wordmark
}
interface FeatureGridItem {
  icon?: ReactNode
  title: string
  description: string
}
interface MediaCarouselSlide {
  cover: BlogCoverSpec
  caption: string // over the cover's lower edge; a gradient slide's only text
}
interface TeamPerson {
  name: string
  role: string
  location?: string // shown as "role · location"
  initials?: string // default: the first letters of the first and last word of the name
  cover?: 1 | 2 | 3 | 4 | 5 | 6 // the gradient preset; default one picked stably from the name
  image?: { src: string; alt: string } // a photo that fills the tile in place of the gradient
}
interface TimelineItem {
  label: string // "2019"
  text: string // one line
}
```

What is left out when content is absent:

- A section whose key is absent, or whose list is empty, is not rendered, heading included. The
  quote renders whenever `testimonial` is given.
- A `story` with no paragraphs is left out entirely: no section, no `id` and no "Read our story"
  button in the hero.
- The closing band needs `cta` and at least one of `careersHref` and `contactHref`.
- The hero always renders. Without `careersHref` and a story it has no buttons.
- The hero's deep bottom padding, which the numbers cards overlap, is there only when the numbers
  render; otherwise its bottom padding matches its top.

The buttons:

| Where        | Button           | Style              | Goes to                                |
| ------------ | ---------------- | ------------------ | -------------------------------------- |
| Hero         | "See open roles" | solid, size `lg`   | `careersHref`, through `linkComponent` |
| Hero         | "Read our story" | outline, size `lg` | `#{storyId}`, a plain anchor           |
| Closing band | "Contact us"     | outline, size `md` | `contactHref`, through `linkComponent` |
| Closing band | "See open roles" | solid, size `md`   | `careersHref`, through `linkComponent` |

In the hero the two sit in a row from `md` and stack full width below it. In the closing band
"Contact us" comes first and "See open roles" ends the row; below `md` they stack full width with
"See open roles" on top. "Read our story" is a native hash link: the browser scrolls the story to
just below the bar and moves focus to the section (it is focusable, `tabIndex={-1}`). The bar's own
buttons (a "Sign in", the phone menu's foot) are the chrome's `actions` and `menuActions`, not the
page's.

## The chrome

`SiteChrome` is the part of `SiteLayout`'s props a site passes to every page: `logo`, `brand`,
`indexHref`, `nav`, `navLabel`, `actions`, `actionsFrom`, `menuActions`, `footerNav`, `tagline`,
`legal`, `footerTone`, `contained`, `year` and `linkComponent`. It leaves out `section`, `search`,
`footer`, `compact`, `content` and `header`. A host wires it like this (the preview does it in
`apps/preview/src/lib/site-chrome.tsx` and `apps/preview/src/components/about/about-demo.tsx`, both
`'use client'`: the chrome marks the current nav link with a hook):

```tsx
'use client'
import { AboutPage, LinkButton, type SiteChrome } from '@kenmoini/ui'
import NextLink from 'next/link'

const chrome: SiteChrome = {
  logo: <Logo />, // drawn in currentColor, see below
  brand: 'Kemo',
  indexHref: '/',
  navLabel: 'Site',
  nav: [
    { label: 'About', href: '/about', current: true },
    { label: 'Blog', href: '/blog' },
  ],
  actions: (
    <LinkButton href="/login" linkComponent={NextLink} variant="outline" size="sm">
      Sign in
    </LinkButton>
  ),
  actionsFrom: 'md', // the bar shows actions from md; repeat them in menuActions
  menuActions: (
    <LinkButton href="/login" linkComponent={NextLink} variant="outline">
      Sign in
    </LinkButton>
  ),
  footerNav: [{ title: 'Company', links: [{ label: 'About', href: '/about' }] }],
  tagline: 'Calm deployments for teams that run their own services.',
  legal: [{ label: 'Privacy', href: '/privacy' }],
  footerTone: 'dark',
  contained: true,
  year: 2026,
  linkComponent: NextLink,
}

<AboutPage chrome={chrome} content={content} careersHref="/careers" contactHref="/contact" />
```

What each part does on this page:

- **The overlay header.** The bar is pinned to the top, once its script has measured it, and `main`
  starts under it (the bar is 3.5rem tall and takes no height from the flow). It is clear (no
  background, border or shadow, and forced dark, so its text is light) while the first `SiteHeroEnd`
  in `main` is below the bar's lower edge, and solid once it has passed above it: the host theme's
  surface with a bottom border, and a shadow once the page has scrolled. `Hero` renders that marker
  after its content, below its buttons and above its bottom padding, so the bar turns solid before
  the numbers cards that overlap the hero's lower edge reach it. The header carries
  `data-header="overlay"`, `data-measured` once script has measured it, and `data-clear` while it
  is clear.
- **A page needs a night `Hero`,** which carries the marker. `AboutPage` always renders one.
  Without a marker the bar is solid once script runs, and a dark solid bar until then (see the
  limits below).
- **A `plain` hero leaves the bar solid.** Only a night hero (the default) renders the marker: the
  clear bar is forced dark, so its text is light, and a `plain` hero follows the host theme, where
  that text would sit light on a light background. `AboutPage` uses the night hero.
- **Before script runs** the bar is clear whenever `main` holds a hero end (CSS `:has()`, in the
  server HTML), and it is not pinned: it takes its place at the top of the page and scrolls away
  with the hero, so it is never clear over the content below. Once script has measured, the bar
  is pinned and the marker's position decides: a page opened at `#story` shows no bar until then
  and ends with the solid bar. Without script the clear bar stays over the hero, at the top.
- **The change** fades the background, border and shadow over 200 ms (none under
  `prefers-reduced-motion`).
- **The hero's top padding** adds `--site-header-offset`, which the layout sets on its root to the
  bar's height under `overlay` and to `0px` otherwise, so the hero's content starts below the bar.
- **Hash links, scripted scrolls and focus** land just below a pinned bar: the theme's global
  CSS pads the document by the bar's height (`scroll-padding-top`) whenever a `sticky` or
  `overlay` bar is on the page, so a hash target, an element scrolled into view by script and a
  control that takes focus under the bar all stop below it. The bar's own content is exempt, so
  focus moving into the bar does not scroll the page.
- **The logo must draw in the current text colour** (`currentColor`). The layout cannot recolour a
  host's `logo` node; the bar sets its text colour to `fg.default` in its own mode, so a
  `currentColor` logo is light on the clear bar and the theme's text colour on the solid one; the
  footer's brand link sets `fg.default` too, so the same node reads on either footer. The
  preview's `BrandMark` with `tone="current"` (`apps/preview/src/components/brand-mark.tsx`) fills
  its square with the current colour and cuts the letter out of it.
- **The phone menu.** Below `md` an "Open menu" button at the end of the bar opens a drawer from
  the end edge titled "Menu": the `nav` links stacked (the current one marked), and `menuActions`
  pinned at its foot, stacked full width. A link closes it, in the list or in the foot, and so
  does the viewport reaching `md`.
  With `actionsFrom="md"` the bar hides `actions` below `md`, so repeat in `menuActions` what a
  phone needs.
- **The footer.** With `footerNav` the footer is columned: the brand and `tagline`, the groups as
  titled lists in one navigation named "Footer" (the titles are not headings), and a base row with
  "© {year} {brand}" and the `legal` links in a list named "Legal". `footerTone="dark"` keeps it
  dark in both themes over the `nightfall` colour (`#130c1f`). `contained` centres the bar's and the
  footer's rows at 72rem, the width the sections use, with the same gutters (`4` below `md`, `7`
  from `md`).

## The marketing sections

Each is exported on its own and takes content as props and buttons as nodes; none takes an href
or a `linkComponent` (a host passes `LinkButton`s in `actions`). `StatsBand`, `LogoCloud`,
`MediaSplit`, `MediaCarousel` and `CtaBand` are whole sections, each in its own
`MarketingSection`: centred at 72rem, with gutters of `4` below `md` and `7` from `md`, and `12` of
space above it (`16` from `md`). `SectionHeading`, `FeatureGrid`, `TeamGrid`, `Testimonial` and
`Timeline` are blocks a page puts in a `MarketingSection` itself, as `AboutPage` does. `Hero` runs
the full width. A section given an empty list renders nothing.

| Component          | What it renders                                                                                                                                                                                                                                                                                                                                                                                                                            | Props                                                                                                                                                                                                |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `Hero`             | The page opener, full width: an eyebrow, the `h1`, a lede and the actions (a row from `md`, stacked full width below), then, on night only, a `SiteHeroEnd`. `night` is the Nightfall gradient, forced dark; `plain` is the canvas in the host theme, and leaves an overlay bar solid. Its top padding adds `--site-header-offset`                                                                                                         | `eyebrow`, `title`, `lede`, `actions`, `tone` (`night`, the default, or `plain`), `align` (`center`, the default, or `start`), `overlap` (a deep bottom padding for a `StatsBand` pulled up over it) |
| `StatsBand`        | Key numbers as cards in a description list named by `label` (visually hidden): four across from `md`, two below; each card shows its value above its label                                                                                                                                                                                                                                                                                 | `label`, `items` (`StatsBandItem[]`), `overlap` (pulls the band up over the section before it)                                                                                                       |
| `LogoCloud`        | A centred eyebrow (`label`) naming a list of logos, spread across the row from `md` (wrapping to another row when they do not fit) and three across below. A logo with `src` is an image whose alt text is its name; without, the name is a muted wordmark                                                                                                                                                                                 | `label`, `logos` (`LogoCloudItem[]`)                                                                                                                                                                 |
| `SectionHeading`   | A section's eyebrow, `h2` and a line under it, with actions at the end of the row (centred below the text with `align="center"`). The row wraps on a narrow screen; with `wrap={false}` the actions stay on the title's row and the text narrows                                                                                                                                                                                           | `eyebrow`, `title`, `description`, `actions`, `align` (`start`, the default, or `center`), `wrap` (default `true`), `id` (on the `h2`)                                                               |
| `MediaSplit`       | A text column (eyebrow, `h2`, then `children`) beside a media column from `md`; stacked below `md`, text first. The section takes `id` and is focusable, so a hash link to it moves focus there                                                                                                                                                                                                                                            | `id`, `eyebrow`, `title`, `children`, `media` (any node), `reverse` (the media first from `md`)                                                                                                      |
| `FeatureGrid`      | A list of cards, each an icon tile, a title and a line: one column below `md` with the icon beside the text, two from `md` with the icon above it, `columns` from `lg`                                                                                                                                                                                                                                                                     | `items` (`FeatureGridItem[]`), `columns` (`2`, `3` or `4`; default `4`)                                                                                                                              |
| `MediaCarousel`    | A carousel named by `label` under an eyebrow and `h2`, with "Previous slides" and "Next slides" at the end of the heading row. Covers with captions, a page at a time: three from `lg`, two from `md`, one below. A dot per page ("Go to page N", the current one wider and `aria-current`) when there is more than one page. No loop, no autoplay; the arrows are off at the ends; while the slides have focus the arrow keys move a page | `id` (on the section), `label`, `eyebrow`, `title`, `slides` (`MediaCarouselSlide[]`)                                                                                                                |
| `TeamGrid`         | A list of portrait tiles (a gradient with the initials, or the photo), each with the name and "role · location": four across from `lg`, three from `md`, two below, everyone at every width. With `trim` (as on this page) it shows the first six from `md` to `lg` and the first four below `md`                                                                                                                                          | `people` (`TeamPerson[]`), `trim` (default `false`)                                                                                                                                                  |
| `Testimonial`      | One card, a `figure`: the quote in large type (`blockquote`) with the person (`figcaption`: avatar, name, role) beside it from `md` and under it below `md`                                                                                                                                                                                                                                                                                | `quote`, `name`, `role`, `avatar` (any node)                                                                                                                                                         |
| `Timeline`         | An ordered list of milestones, each a dot on a rule with its label and line: horizontal from `md`, a vertical rule on the start side below                                                                                                                                                                                                                                                                                                 | `items` (`TimelineItem[]`)                                                                                                                                                                           |
| `CtaBand`          | The closing band, an inset rounded card: an `h2` and a line, actions at the end of the row. `night` is the Nightfall gradient, forced dark; `plain` is a bordered surface. Below `md` the actions stack full width in reverse order                                                                                                                                                                                                        | `title`, `description`, `actions` (secondary first, primary last), `tone` (`night`, the default, or `plain`)                                                                                         |
| `MarketingSection` | The `section` the others sit in, for a block of your own between them. Style props override its width, gutters and space above                                                                                                                                                                                                                                                                                                             | a `section`'s props and style props                                                                                                                                                                  |

On a night block (the night `Hero`, the night `CtaBand`, the clear bar) an outline button gets a
translucent white border, so it does not disappear on the gradient.

## Limits

Each is a row under "About page and site chrome" in [Known issues](known-issues.md):

- `header="overlay"` on a page with no night `Hero` paints a dark solid bar until its script runs
  (M2).
- Until its script has measured, the overlay bar is not pinned: a page opened at a hash, or
  reloaded mid-page, shows no bar until then, and a visitor without script sees the clear bar only
  over the hero (M3).
- When the bar changes state its text colours switch at once while its background fades (M4).
- A child that sets its own `colorPalette` inside a night block loses the outline buttons' light
  border (M7).
- The carousel keeps its page number, not the slides on screen, when the viewport crosses a
  breakpoint. Before its script runs a swipe on a phone moves three slides, the dots are the
  desktop page's and every slide is hidden from assistive technology; paging is a smooth scroll
  under reduced motion too (M9). Its arrows stay in the tab order at the ends (M10).
- The story section takes focus from "Read our story" without a visible focus indicator (M11).
- A `SiteLayout` rendered from a server component needs a `linkComponent` that can cross into a
  client component, such as Next's `Link` (M13).

One more is the host's to handle rather than a known issue. "Read our story" (`#story`) and
`SiteLayout`'s skip link (`#main`) are plain anchors: the browser's jump through one adds a history
entry whose state is `null`, and Next's App Router does nothing on Back or Forward onto such an
entry, so Back to it from another page changes the address and leaves that page on screen. A Next
host hands the entry to the router when the jump is made: on `hashchange`, when `history.state` is
`null` and only the fragment changed, it calls
`history.replaceState(history.state, '', location.href)`, and Next's patched `replaceState` has the
router write its own state onto the entry. The preview does this for every page, once, in its root
layout (`InPageLinkHistory`, `apps/preview/src/components/in-page-link-history.tsx`).
The hand-over has limits of its own (known issue C23).

Not included: a second layout, Markdown or a CMS for the copy, scroll-triggered animation, video,
autoplay, and a careers list or a contact form (those pages are their own families).

## In the preview

`/about` (`apps/preview/src/app/about/page.tsx`) renders `AboutDemo`
(`apps/preview/src/components/about/about-demo.tsx`): `AboutPage` with the preview's site chrome,
the mock content, `careersHref="/careers"` and `contactHref="/contact"`. "See open roles" reaches
the Careers openings page and "Contact us" the Contact page. The preview panel lists the page as
"About" under "Pages".

- **The chrome** is `useSiteChrome()` in `apps/preview/src/lib/site-chrome.tsx`, the chrome the
  preview's company pages share: brand "Kemo" with `BrandMark` (`letter="K"`, `tone="current"`),
  the nav About, Blog, Community (the forum), Contact and Careers, with the current section marked
  through `useCurrentPath` (a link is current on its own path and on the paths under it, so Contact
  is marked on both Contact layouts and Careers on every role's page); an outline "Sign in" to
  `/login` from `md` (`actionsFrom="md"`); in the phone menu a solid "See open roles" (to
  `/careers`) above an outline "Sign in"; footer groups Product (Console, Components), Company
  (About, Blog, Careers) and Support (Contact, FAQ, Community); a tagline; the legal links Privacy
  and Terms (`#privacy`, `#terms`); `footerTone="dark"`, `contained` and `year={2026}`.
  Its `linkComponent` is Next's `Link`. The nav and the footer list only pages that exist.
- **The content** is `aboutContent` in `apps/preview/src/lib/mock-about.tsx`, the approved
  playback's copy: four numbers, six text wordmarks, the story with a gradient cover, four values
  with `lucide-react` icons, six carousel slides (two pages at desktop width), eight people (four
  of them the blog mock's authors), a quote with a gradient initials tile as the avatar, five
  milestones and the closing band.
