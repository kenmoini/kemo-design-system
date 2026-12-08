# Development

## Dev workflow

`make dev` first runs `pnpm --filter @kemo/ui lib`, then starts two watchers together with
`concurrently`:

- `pnpm --filter @kemo/ui watch` runs `panda codegen` once, then `panda codegen --watch` and
  `panda lib --watch` together. The lib watcher re-emits the manifest in `packages/ui/dist/panda`
  and the codegen watcher regenerates `styled-system`, so token and recipe changes are picked up
  without a restart.
- `pnpm --filter @kemo/preview dev` runs Next.js (Turbopack) with the Panda PostCSS plugin.

`lib` runs first because the preview's `panda codegen` reads the design-system manifest
(`dist/panda/lib.json`) through `designSystem: '@kemo/ui'`. Without it Panda fails with
`design_system_manifest_not_found`. `pnpm install` only runs `panda codegen` in `packages/ui` (its
`prepare` script), not `panda lib`, which is why `make install` also runs `lib`.

CSS from a change in `packages/ui` can lag: the edit is picked up by `panda lib`, which rewrites
the manifest, and only then does the preview's Panda plugin regenerate CSS. Give it a moment
before assuming a change did not apply.

`make build` builds `@kemo/ui` and then the preview. `make start` runs `next start` on the result.
The preview uses `output: 'standalone'`, so `next start` prints a warning about it. It still
serves; the container runs the real standalone server.

`next dev` and `next build` download DM Sans through `next/font/google`, so they need outbound
network access.

## Testing

| Command                   | What it runs                                                                                                                     |
| ------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| `make test` (`pnpm test`) | Vitest in `packages/ui` and `apps/preview`, then Node's test runner for `scripts/`                                               |
| `pnpm test:scripts`       | Only the `scripts/` tests (`scripts/park-ui` and the Pages server in `scripts/pages`)                                            |
| `make e2e-install`        | Once: installs Chromium for Playwright (`pnpm e2e:install`)                                                                      |
| `make e2e`                | Builds, then runs the Playwright suite on port 3100; `pnpm test:e2e` alone needs a prior build                                   |
| `make pages-e2e`          | Builds the static export, then runs the Pages smoke suite on port 3101 (see GitHub Pages below)                                  |
| `make check`              | Builds the Panda manifest (the unit tests read it), then lint, format check, typecheck and unit tests                            |
| `make gallery`            | Builds, then captures the screenshot gallery into `docs/gallery` (see below); `pnpm gallery` captures against the existing build |

The e2e suite loads every route (landing page, auth pages, component pages, dashboard, Access tabs,
Deployments pages, FAQ, Blank page, blog pages and status pages) and fails on any console error or uncaught page error. It also checks the
theme (font, radii), dark mode through the preview panel's theme toggle, and that the panel
navigates, closes and marks the current page. On the auth pages, where any uncaught page error (such
as an escaped `onSubmit` rejection) fails the test, it checks validation and the mock error on every
form, the sent state and that its heading takes focus, the read-only email, that a click on the
terms link leaves the checkbox alone, and that the drawer stays dark in a light host, ignores
Escape, fills a 375px viewport with the paired fields stacked, and leaves the preview panel usable.
On the dashboard it checks the shell's landmarks and the nine card titles, the chart's table toggle,
that dark mode changes the series colours, the icon rail just below `lg` (1023px), the navigation
drawer and no horizontal overflow at 375px, and that the live event stream grows. On the status and
console pages it checks that the 404 heading is light on the gradient with both actions and no
overflow at 375px, that an unknown URL answers 404 with the status page, that the error boundary
shows the 500 page and "Try again" renders the route again, the maintenance window, and that the FAQ
index jumps to a topic and marks it current (also the last topic at 1440×900, which the page cannot
scroll to the top) and a question's anchor sets the hash. On the Access page it checks that the tabs
are links that mark the current tab, that the users table searches and filters, that "Bulk actions"
follows the selection, adding a user through the dialog and disabling one from its row menu, the
Overview widgets, the Audit layout and the OIDC sync badges, that an unknown tab answers 404, and
at 375px the scrolled tab strip, the "Filters" drawer and no horizontal overflow. On the
Deployments pages it checks that a cluster scope narrows the list and survives a reload, the labels
filter, opening a Deployment from the list, switching the related kinds, editing replicas in the
YAML editor and saving after a trip to the Overview (the draft is still there), that a schema
problem blocks Save, that the schema browser follows the cursor, that "Download clean YAML" has no
`resourceVersion` or `status`, the Events filters, and at 375px the stacked scope pickers, the
"Filters" drawer and no horizontal overflow. On the blog pages
it checks every variation from index to post and back and the topic filter, pagination, the
subscribe dialog and rail (and its failure) and that focus lands on the confirmation, posting a
comment and a reply (focus returns to Reply) and posting without `crypto.randomUUID`, a rejected and
a long comment, the empty state, the Magazine post's centred reading column, the Journal's current
section, its rail resting above Copy link at the end of the post, and at 375px its rail and a Tab
order that runs down the page, Copy link and dark mode. The forum suite
(`apps/preview/e2e/forum.spec.ts`) covers the twelve forum pages, their filters, search, paging,
replies, reactions, votes, accept, follow, comments, topic creation, the failure path and 375px. It
runs against a built preview, so build first (`make e2e` does). Playwright serves it itself on port
3100 (`next start -p 3100`) and never reuses a running server, so a `next dev` on 3000 is left alone.
`apps/preview/e2e/components.spec.ts` checks the nine component pages: their tabs, one `h2` per
section with a matching rail, and the live examples. `apps/preview/e2e/settings.spec.ts` checks the
Settings demo: the five tabs as links, a draft and the Export card's options across tabs, the
refusals a visitor can reach (a name or website with "fail", an empty name, a picture too large or
two at once, a code ending in 0) but not the website's host-name error, a typed "Pause until" day
before the demo's today, the toasts, the sessions' hover card by pointer and by touch, focus after
Sign out and Delete workspace, and no horizontal scroll at 375px. `apps/preview/e2e/about.spec.ts`
checks the About page: it answers 200 with one `h1`, does not scroll sideways at 375 or 768px, and
its overlay bar is clear at the top (`data-clear` and a transparent computed background), solid
after scrolling to "What we hold to" and clear again back at the top, in both themes, with a solid
bar that differs between them; the bar is still clear while the bottom of the hero's lower button
is 12px below the bar's lower edge and solid once it is 4px above it; opened at `/about#story` the
page ends with a solid bar pinned at the top, the story heading below it and the story section
focused. With JavaScript disabled (a context option) the bar is clear over the hero (a transparent
background, light text) and, at `/about#story`, wholly above the viewport, so no part of it is over
the story. A nav link shows a focus ring (an outline style, a width and a colour that is not
transparent) on the clear and on the solid bar in both themes, and focus moving into the pinned bar
leaves the page where it was; the hero's last button, focused by script while it sits under the
bar, lands below the bar. It also checks that the footer's background is the same in both themes
while a values card's is not, the footer's "Footer" navigation with its three groups and its
"Legal" list, the `/careers` and `/contact` hrefs of the hero's and the closing band's buttons, that
"Contact us" opens the Contact page, that "Read our story" brings the story heading into view below
the bar and focuses the story section,
and 8, 6 and 4 team tiles at 1440, 800 and 375px. At 375px the phone menu opens with the site links (About
current) and both buttons, hides the preview panel's trigger and leaves "Sign in" uncovered; Escape
closes it, returns focus to "Open menu" and the page scrolls again; a link navigates and no menu is
open on the next page; widening to 1024px closes it, after which a hero link takes focus and the
wheel scrolls the page. At 1440px the carousel starts with Previous off
and two dots, Next shows the second page and turns itself off, the first dot and Previous each
return to the first page, and the right arrow key moves the focused slides.
`apps/preview/e2e/contact.spec.ts` checks the Contact page: `/contact` lands on the side-by-side
layout and an unknown layout answers 404; the side-by-side channel links and the self-service
shortcut links go where they say; the self-service FAQ opens one question at a time and closes the
open one. In each layout it checks that the page answers 200 with one `h1` (the layout's own), does
not scroll sideways at 375 or 768px and marks Contact as the one current Site link; that an empty
Send at 375px, with Name hidden under the bar, names each missing field (also as the field's
description), nothing having been validated before, and focuses Name wholly below the bar; that
fixing a field clears its error and leaves the others; that a send with "fail" in the message,
pressed with the top of the form out of sight at 1440 and at 375px, shows a disabled "Sending"
button (the page's clock paused) and then the alert, named by the mock's sentence, focused and
wholly in view below the bar, with every value kept; that a good send on Support focuses "Message
sent" over its three lines, and "Send another message" brings back an empty form on Support with
focus on Name; that a double click sends once; that the topic changes the line beside Send (Send's
description) and shows the Security note (also the topic control's description); that
`?topic=security` opens on Security and `?topic=nope` on Sales; that the count shows from 1,800
characters and Send refuses 2,001, keeping the text; that the bar stays pinned at the top after
scrolling; and that a card differs between the light and the dark theme. The blog, forum and
starter specs each check that at 375px "Open menu" opens a dialog named "Menu" holding every link of
the page's navigation, in order, and that Escape closes it and returns focus to the button (the
blog's also that the
drawer's header row is as tall as the bar); the smoke spec checks that the preview panel's trigger
hides while a modal drawer is open and stays on the auth pages' non-modal drawer. The specs share
`apps/preview/e2e/helpers.ts` (`hydrated`, `open`, `watchErrors` and, for new specs, `guardErrors`),
and `apps/preview/e2e/starters.spec.ts` covers the three starter routes: the console starter in fill
mode (`/blank/fill`) and the standalone starters (`/blank/site`, `/blank/site-fill`). The screenshot
gallery uses 3100 too, so the two cannot run at the same time.

## Screenshot gallery

[docs/gallery](gallery/README.md) holds a full-page screenshot of every preview page, grouped by
family (one per guide), with a generated README that links each family to its guide. The capture is
a Playwright run driven by the manifest in `apps/preview/gallery/manifest.ts`
(`apps/preview/playwright.gallery.config.ts`): one test per page and theme loads the route on a
built preview, waits for hydration, the h1, fonts and network idle, hides the preview panel's
trigger, runs the entry's optional `setup` step (open a dialog, press a toggle, scroll), and saves
`docs/gallery/<family>/<id>.png` and `<id>.dark.png` at a 1440×900 viewport, one per host theme
(dark mode comes from `prefers-color-scheme`, which next-themes follows). Pages that force dark
mode (auth, status) set `themes: ['light']` and are captured once. Two optional fields change the
capture: `viewport` (`{ width, height }`) loads and captures the page at that size instead (set
before the page loads, so it renders at that width from the start), and `fullPage: false` saves
only the viewport, the first screen or wherever `setup` scrolled to, instead of the whole page.
The About family uses both: its phone shots are at 375×812, and the scrolled bar and the open
phone menu are viewport-only. So does the Contact family: a phone shot of each layout, and the
form's errors (after an empty Send) and its confirmation (after filling the form, sending and
waiting for "Message sent") viewport-only. After the run, `gallery/write-index.ts` rewrites
`docs/gallery/README.md` from the manifest, so the README is generated (Prettier ignores it) and
the manifest is the only place to edit. Under such a shot the README says "phone, 375×812" (a
viewport narrower than `md`, 768px; a wider one gives only its size) or "viewport only", and a
phone shot's thumbnail is shown at its own width rather than scaled up.

`make gallery` builds first, then captures; `pnpm gallery` captures against the existing build.
The run serves the build on port 3100 so a `next dev` on 3000 is left alone. `GALLERY_ONLY` limits a
run to family ids, shot ids or both (`GALLERY_ONLY=blog,deployments/yaml pnpm gallery`, or `make
gallery ONLY=blog`) and `GALLERY_THEMES=dark` to one theme; the index is still rewritten in full,
with a "not captured yet" cell for any shot whose PNG is missing. A family id that equals another
family's shot id selects both (`GALLERY_ONLY=settings` captures the Settings family and the Access
family's `settings` shot); a `family/shot` entry selects a single shot. The About family's first
shot is also named `about`, so `GALLERY_ONLY=about` is the whole family and `about/about` that one
shot; no other family has a shot of that name. Live widgets (event streams,
the demo clock) make a re-capture differ pixel for pixel, so re-run only the family you changed and
commit its PNGs with the index.

A visual check after a phase compares the new capture against a same-day capture of the previous
commit, not against the committed PNGs: those can differ from any new capture by scattered
anti-aliasing pixels.

Every page or component phase ends with a gallery entry: add the route (and a `setup` for a state
worth showing) to the manifest, capture it, check the PNG, and commit it with the code. The
component pages' shots come from the registry (`apps/preview/src/lib/component-groups.ts`), so a
new group gets its shot without an entry; only a `setup` or a note goes in `componentShotExtras`.
Mock data is what the pages show, so keep the manifest's ids (the Deployment name, the post slug)
in step with the mocks; an entry with a `heading` fails instead of saving a client-side 404.

## CI

GitHub Actions runs six jobs:

- `check`: install, `pnpm lint`, `pnpm format:check`, `pnpm typecheck`, `pnpm test`
- `e2e`: `pnpm build`, `pnpm e2e:install`, `pnpm test:e2e`
- `container`: builds the image with the Containerfile for `linux/amd64` and `linux/arm64`, each on a
  runner of that architecture (Docker Buildx). On a push to `main` each build is pushed to GHCR by
  digest
- `container-merge`: on a push to `main`, joins the two digests into one multi-platform image at
  `ghcr.io/<owner>/<repository>` (lowercased), tagged `main`, the commit hash (short and long) and
  `latest`
- `pages-build`: the static export with `NEXT_OUTPUT=export` and
  `NEXT_PUBLIC_BASE_PATH=/kemo-design-system`, then `pnpm --filter @kemo/preview test:e2e:pages`.
  On a push to `main` it also uploads `apps/preview/out` as the Pages artifact
- `pages-deploy`: on a push to `main`, after `check`, `e2e` and `pages-build`, deploys that artifact
  to the `github-pages` environment

Pull requests build and check the export and build the image for both platforms, but publish
neither. The checks, both builds of the preview and a single-platform image can be reproduced
locally with `make`.

## GitHub Pages

The preview is published at https://kenmoini.github.io/kemo-design-system/. The same route code
builds two ways, chosen by two environment variables read in `apps/preview/next.config.ts`:

| Variable                | Value                           | Effect                                                                                                               |
| ----------------------- | ------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| `NEXT_OUTPUT`           | unset or `standalone`           | The Node server build that `make start` and the container run                                                        |
| `NEXT_OUTPUT`           | `export`                        | A static site in `apps/preview/out`, with `trailingSlash: true`                                                      |
| `NEXT_PUBLIC_BASE_PATH` | empty, or `/kemo-design-system` | The sub-path Next serves the app under; `withBasePath` in `apps/preview/src/lib/base-path.ts` adds it to asset paths |

Any other `NEXT_OUTPUT` value, or a base path that does not start with `/` or ends with `/`, fails
the build. With both unset the build is the standalone one.

| Command            | What it does                                                                                           |
| ------------------ | ------------------------------------------------------------------------------------------------------ |
| `make pages-build` | Builds the export under `PAGES_BASE_PATH` (default `/kemo-design-system`) into `apps/preview/out`      |
| `make pages-serve` | Serves `apps/preview/out` on port 3101 the way Pages does: `http://localhost:3101/kemo-design-system/` |
| `make pages-e2e`   | `make pages-build`, then the smoke suite (`pnpm --filter @kemo/preview test:e2e:pages`)                |

`make pages-build` runs `next build`, which writes `.next` too, replacing the standalone build there.
Run `make build` again before `make start`, `pnpm test:e2e` or `pnpm gallery`, which use the build
as it is (`make e2e` and `make gallery` build first).

`scripts/pages/serve.mjs` is a small server with no dependencies. It answers only under the base
path, serves a folder through its `index.html`, finds `/page` in `page.html`, redirects a folder
without a trailing slash to the one with it, and answers anything missing with `404.html` and
status 404. The smoke suite (`apps/preview/e2e-pages/pages.spec.ts`, configured in
`apps/preview/playwright.pages.config.ts`) starts it on port 3101, so it can run next to the main
suite on 3100, and it does not build: run it after `make pages-build`. It checks that the home page
is styled with DM Sans, that the base path and a page without its trailing slash reach their pages,
that `/blog/` redirects in the browser to `/blog/editorial-list/`, that a panel link navigates
client-side without reloading the document and marks its page current in the panel, that
`/blank/site/` marks Starter, and only Starter, current in its "Site" navigation, that `/about/` has
one `h1`, marks About current in its "Site" navigation (the address ends with a slash, the link's
href does not) and that "Read our story" moves to `#story`, brings the story heading into view below
the bar and focuses the story section, that Contact in that navigation leads from `/about/` to
`/contact/side-by-side/` and its `h1`, that `/contact/` redirects in the browser to
`/contact/side-by-side/`, that `/contact/self-service/?topic=security` opens with Security chosen
and marks Contact current (the address is under the link's href), that the forum search reads
`?q=`, that a created topic and a created Deployment open on their placeholder pages (the
Deployment's YAML tab showing the editor), that "Edit YAML" in the Deployments list's row menu
opens a created Deployment on its YAML tab, that the error boundary and an unknown address (a 404
with the not-found page) render, that no link in the pages or the preview panel leaves the base
path, and that a reference image on `/components/data-display/` loads. Each test also fails on a
console error. The suite and its Playwright config
read the base path from the `PAGES_BASE_PATH` environment variable, which `make pages-e2e` sets from
the Makefile's value and which defaults to `/kemo-design-system`; the workflow writes the base path
out in full, so changing `PAGES_BASE_PATH` means changing the workflow too.

Every page of the export is a folder with an `index.html`, so its address ends with a slash:
`/dashboard/`, `/forum/boards/`. The host redirects the address without it. Two routes are placeholders
for what a visitor creates, because a static host has no page for a name it did not build:

- A topic created in the visit opens at `/forum/<variation>/t/?slug=<slug>`; seeded topics keep
  `/forum/<variation>/t/<slug>/`.
- A Deployment created in the visit opens at
  `/deployments/created/?cluster=&namespace=&name=`, with an optional `&tab=yaml` or `&tab=events`.

Both find the item in the page's state in the browser, so reloading one empties the state and shows
the 404 page (see [Forum pages](forum-pages.md) and [Deployments pages](deployments-pages.md)).

One setting is made once, in the repository: Settings, Pages, Source set to "GitHub Actions". The
`pages-deploy` job then publishes to the `github-pages` environment, with the `pages: write` and
`id-token: write` permissions it declares. A fork or a recreated repository has to set it again, and
a fork must also enable Actions for the workflow to run. A fork keeps the repository name, so its
base path stays `/kemo-design-system` and only the host changes; the base path changes only if the
repository is renamed or the site gets a custom domain, and then `PAGES_BASE_PATH` and the workflow
change with it.

## Container

The Containerfile builds on a UBI 9 Node 24 image, runs the Next.js standalone server on port
8080 as user 1001, and is built with `make container-build` and run with `make container-run`.
`CONTAINER_ENGINE` (default `podman`) and `IMAGE` (default `kemo-design-system:local`) can be
overridden, for example `make container-build CONTAINER_ENGINE=docker`. The build needs network
access because `next build` fetches DM Sans from Google Fonts.

CI builds the same Containerfile with Docker Buildx, which reads `.dockerignore` and not
`.containerignore`. A CI checkout is clean, so of what `.containerignore` lists only `.git` is
there to be copied, and it reaches the build stage only, never the runtime image.
