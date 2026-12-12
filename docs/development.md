# Development

## Dev workflow

`make dev` first runs `pnpm --filter @kenmoini/ui --fail-if-no-match lib`, then starts two watchers
together with `concurrently`:

- `pnpm --filter @kenmoini/ui --fail-if-no-match watch` runs `panda codegen` once, then
  `panda codegen --watch` and `panda lib --watch` together. The lib watcher re-emits the manifest in
  `packages/ui/dist/panda` and the codegen watcher regenerates `styled-system`, so token and recipe
  changes are picked up without a restart.
- `pnpm --filter @kemo/preview --fail-if-no-match dev` runs Next.js (Turbopack) with the Panda
  PostCSS plugin.

`lib` runs first because the preview's `panda codegen` reads the design-system manifest
(`dist/panda/lib.json`) through `designSystem: '@kenmoini/ui'`. Without it Panda fails with
`design_system_manifest_not_found`. `pnpm install` only runs `panda codegen` in `packages/ui` (its
`prepare` script), not `panda lib`, which is why `make install` also runs `lib`.

CSS from a change in `packages/ui` can lag: the edit is picked up by `panda lib`, which rewrites
the manifest, and only then does the preview's Panda plugin regenerate CSS. Give it a moment
before assuming a change did not apply.

`make build` builds `@kenmoini/ui` and then the preview. `make start` runs `next start` on the result.
The preview uses `output: 'standalone'`, so `next start` prints a warning about it. It still
serves; the container runs the real standalone server.

Every command in the root scripts, the Makefile, the Containerfile and CI that picks a package
with `--filter` also passes `--fail-if-no-match`. Without it, pnpm runs nothing and exits 0 when
the name matches no package (a typo, or a package renamed under the command); with it, pnpm exits 1
with "No projects matched the filters". pnpm 12.4 has no setting that makes this the default (a
`failIfNoMatch` key in `pnpm-workspace.yaml` or `fail-if-no-match` in `.npmrc` is ignored), so each
command carries the flag.

The preview's root layout (`apps/preview/src/app/layout.tsx`) mounts `InPageLinkHistory`
(`apps/preview/src/components/in-page-link-history.tsx`) for every page. A plain in-page link
(About's "Read our story", the Careers hero's "See 8 open roles", a role's "Apply for this role",
the skip link) is the browser's own jump, which adds a history entry whose state is `null`, and
Next's App Router does nothing on Back or Forward onto such an entry: Back to it from the next page
would change the address and leave that page on screen. On `hashchange`, when `history.state` is
`null` and only the fragment changed, `InPageLinkHistory` calls
`history.replaceState(history.state, '', location.href)`; Next patches `replaceState`, and the
patched call has the router write its own state onto the entry, as it does for the Careers filters'
own `replaceState` calls. The jump's scrolling and focus stay the browser's. Any Next host of the
library's pages needs the same (see the Limits of [Careers pages](careers-pages.md) and
[About page](about-page.md)). What the hand-over does not cover is known issue C23.

`next dev` and `next build` download DM Sans through `next/font/google`, so they need outbound
network access.

## Testing

| Command                    | What it runs                                                                                                                     |
| -------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| `make test` (`pnpm test`)  | Vitest in `packages/ui` and `apps/preview`, then Node's test runner for `scripts/`                                               |
| `pnpm test:scripts`        | Only the `scripts/` tests (`scripts/park-ui`, the Pages server in `scripts/pages` and the release rules in `scripts/release`)    |
| `make e2e-install`         | Once: installs Chromium for Playwright (`pnpm e2e:install`)                                                                      |
| `make e2e`                 | Builds, then runs the Playwright suite on port 3100; `pnpm test:e2e` alone needs a prior build                                   |
| `make pages-e2e`           | Builds the static export, then runs the Pages smoke suite on port 3101 (see GitHub Pages below)                                  |
| `make check`               | Builds the Panda manifest (the unit tests read it), then lint, format check, typecheck and unit tests                            |
| `make gallery`             | Builds, then captures the screenshot gallery into `docs/gallery` (see below); `pnpm gallery` captures against the existing build |
| `make release-check-quick` | Packs `@kenmoini/ui` into a temporary folder and checks the tarball (see below)                                                  |
| `make release-check`       | Packs `@kenmoini/ui`, installs it into a fresh Next.js app outside the repository and builds it; needs the network (see below)   |

The release checks come in two levels: the quick one reads the tarball, the full one uses it.

`make release-check-quick` runs `node scripts/release/check.mjs pack-check`: `pnpm pack` in
`packages/ui` into a temporary folder (the package's `prepack`, `panda codegen && panda lib`,
regenerates `styled-system` and `dist/panda` first), then the tarball rules in
`scripts/release/rules.mjs`. It fails on a test file, test set-up file or test fixture in the
tarball; on an entry outside `package/` or with a `..` segment; on a missing `package.json`,
`README.md`, `LICENSE`, `src/index.ts`, `styled-system/css/index.js`, `dist/panda/lib.json`,
`dist/panda/preset.mjs` or `dist/panda/buildinfo.json`, a missing file that the packed
`package.json`'s `exports` points at (targets with a `*` are skipped), or a missing file that
`lib.json` lists (the library's source files, which Panda extracts again when it cannot use
`buildinfo.json`); on a name other than `@kenmoini/ui` in `package.json` or in `lib.json`; on a
version missing from either, or different between the two; on a `peerDependencies` without
`react`, `react-dom`, `@pandacss/dev`, `@pandacss/preset-base` or `@pandacss/preset-panda` (an app
that installs them builds whether they are declared or not, so this rule is what notices one
dropped); and on a `scripts.prepack` or a `workspace:`, `catalog:`, `file:` or `link:` range left
in the packed `package.json`. It does not reach a registry, and it removes the temporary folder.
The `test-` prefix is reserved for test fixtures: the package's `files`, Panda's `exclude` and the
tarball rule all treat a module under `src` named `test-…` as one, so a real module with that name
would leave both the tarball and the manifest while `pack-check` stays green. `check.mjs` also has
the `tarball`, `tag`, `dist-tag`, `integrity`, `npm-stage`, `state`, `earlier-artifact`, `repack`
and `earlier-sends` commands the release workflow uses (see [Releasing](releasing.md));
`node scripts/release/check.mjs` with no command prints what each does.

`make release-check` runs `node scripts/release/consumer-check.mjs`, the full check: whether the
tarball works in an app outside this workspace. It packs `packages/ui` as the quick check does
(`node scripts/release/consumer-check.mjs <file.tgz>` takes a tarball instead) and applies the same
tarball rules. It then copies `scripts/release/fixture`, a minimal Next.js app that uses
`@kenmoini/ui` with Panda as an app outside this workspace would, into a new temporary folder
outside the repository, writes the tarball's absolute path into the copy's `package.json` as the
`@kenmoini/ui` dependency (`file:`), and runs these steps there, printing each one's name and how
long it took:

| Step               | What a pass shows                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| ------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `install`          | `pnpm install` from the npm registry resolves the tarball's dependencies and peers for an app that installs only the fixture's dependencies. The app has no lockfile, so it gets the newest versions its ranges allow, as a new consumer would; the step prints the Next.js, React, Panda and TypeScript versions it got. pnpm only warns when an installed version is outside a peer range, so the step then runs `pnpm peers check --json` and fails on any range `@kenmoini/ui` declares that the app does not meet, listing each; other packages' peer warnings do not fail it. A report without the app's own entry (`"."`, with its `bad` and `missing` objects) fails it too: pnpm prints `{}` when the app has no lockfile (a global `lockfile: false`), and then no peer was checked                                                                                                                                                                           |
| `panda codegen`    | Panda loads the design system from the installed package (`designSystem: '@kenmoini/ui'`) with no warning (`--max-warnings 0`). When Panda cannot use `dist/panda/buildinfo.json` (missing, unreadable, corrupt or of another schema version), or the app's class-name options differ from the library's, it warns and extracts the library's shipped source instead; here that warning fails the step                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `panda cssgen`     | The same, for the stylesheet (`styled-system/styles.css`)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `stylesheet`       | The stylesheet has a rule for `.button--size_2xl`, the button size the app's page passes and the library never does (Panda extracted the app's own code), and for `.bg-grad_status`, an atomic class only the library's `StatusLayout` uses (the library's own styles reached the app, from its build info or from the shipped source Panda falls back to; that the build info itself was used is what the two Panda steps' `--max-warnings 0` shows)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `next typegen`     | Next.js writes `next-env.d.ts` and the route types, as `next build` does before its own type-check, so the next step sees Next's types, its `declare module '*.css'` among them                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `tsc --noEmit`     | The library's TypeScript source type-checks under the app's `tsconfig.json`, with `--noUncheckedSideEffectImports` added on the command line: every module the package's entry reaches, so an import that resolves to nothing fails here, a side-effect-only `import 'x'` included, even in a module the page never uses. Some imports still pass when the file is missing, because Next's ambient declarations (`next/types/global.d.ts` and `next/image-types/global.d.ts`, which `next-env.d.ts` references) match any path of their kind: a side-effect import of a `.css`, `.sass` or `.scss` file or of `server-only` or `client-only`, and a default import of a CSS module (`*.module.css`, `*.module.sass`, `*.module.scss`) or of an image (`.png`, `.svg`, `.jpg` and the other formats Next declares). The library has no such import today. TypeScript checks a package's `.ts` files with the app's own options (`skipLibCheck` skips only `.d.ts` files) |
| `next build`       | Next.js compiles the package's modules the page uses (`transpilePackages`) and prerenders the page, a server component that renders the library's client components. The package declares `sideEffects: false`, so modules the page does not use are left out of the build; covering the whole entry is the `tsc` step's part                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `built stylesheet` | The CSS `next build` wrote, through Panda's PostCSS plugin and the layer order in the app's global CSS, has the same two rules                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |

The first failure stops the run and prints that step's output. Each command has a time limit (5
minutes for the pack, 10 for the install and for `tsc`, 15 for `next build`, 3 for each of the
others), after which it is stopped with everything it started. Every command runs without the
variables that carry a registry token or a workflow's credentials (`NODE_AUTH_TOKEN`, `NPM_TOKEN`,
`GITHUB_TOKEN`, `GH_TOKEN`, `GITHUB_PACKAGES_TOKEN`, the `ACTIONS_ID_TOKEN_REQUEST_*` pair,
`ACTIONS_RUNTIME_TOKEN`, and any `npm_config_*` or `pnpm_config_*` setting of an `_auth`,
`_authToken` or `_password`) and with Next.js's telemetry off. On a developer machine pnpm still
reads the registry credentials in your own user configuration (`~/.npmrc`), which this does not
cover. A `${GITHUB_PACKAGES_TOKEN}` there has no value to expand in the check's commands, and they
still pass without a warning (pnpm 12.4.2, checked with a scratch user configuration). In CI
neither the `consumer` job nor the release workflow's `pack` job gives `actions/setup-node` a
`registry-url`, so neither writes a user configuration with a token. A pass removes the temporary
folder unless `--keep` is given; after a failure the folder is left and its path printed. The
app's own `pnpm-workspace.yaml` makes it a workspace of its own, so it never joins this one, and it
denies Panda's `@parcel/watcher` its build script: pnpm refuses to install while a dependency's
build script is neither allowed nor denied. The
fixture's `dev`, `build` and `typecheck` scripts run `panda codegen` first; the check runs its own
commands one step at a time instead. The install goes through pnpm's shared store, so a package
downloaded once is not downloaded again. A run takes about two and a half minutes on a laptop,
cold store or warm: most of it is the two type-checks of the library's source, by `tsc` and by
`next build`, about 70 seconds each. `pnpm lint` checks `scripts/release/fixture` with the
general JavaScript and TypeScript rules and `pnpm format:check` checks its formatting; it is not a
workspace package and holds no tests, so `pnpm typecheck` and `pnpm test` do not reach it. Two
tests in `scripts/release/consumer-check.test.mjs` hold it to the rest: its `@kenmoini/ui` range
must be `^<major>.<minor>.0` of the library's version, and each of its files must be one of
[Consuming](consuming.md)'s code blocks, line for line, with blank lines, indentation and comment
lines (`//`, `#` or a whole `/* … */`) aside.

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
replies, reactions, votes, accept, follow, comments, topic creation, the failure path and 375px: no
sideways scroll, and the top bar's items inside its padding (`barOverhang`; the blog's 375px checks
use it too), because a row that fits only by reaching into its padding passes on a Mac and scrolls
on Linux (CI), where Chromium rounds each glyph's advance to a whole pixel and DM Sans comes out
about 5% wider. It runs against a built preview, so build first (`make e2e` does). Playwright serves
it itself on port 3100 (`next start -p 3100`) and never reuses a running server, so a `next dev` on
3000 is left alone.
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
"Contact us" opens the Contact page and "See open roles" the Careers page, that "Read our story"
brings the story heading into view below the bar and focuses the story section, that Back from the
Blog, reached through the bar's link after "Read our story", brings About back at `/about#story`,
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
Send at 375px, with Name wholly hidden under the bar, names each missing field (also as the field's
description), nothing having been validated before, and focuses Name wholly below the bar; that
fixing a field clears its error and leaves the others; that a Name typed in and emptied, and a Work
email holding "priya", each left with Tab, keep the border colour of a required field not yet
touched and show no message (no red before Send); that a send with "fail" in the message,
pressed with the top of the form out of sight at 1440 and at 375px, shows a disabled "Sending"
button (the page's clock paused) and then the alert, named by the mock's sentence, focused and
wholly in view below the bar, with every value kept; that a good send on Support focuses "Message
sent" over its three lines, and "Send another message" brings back an empty form on Support with
focus on Name; that a good send at 375×844, pressed with the form's top 50px above the screen so
that "Message sent" appears wholly under the bar (the test checks where it appeared, and that the
shorter page still reaches the scroll Send was pressed at), focuses it wholly below the bar; that a
double click sends once; that the topic changes the line beside Send (Send's description) and shows
the Security note (also the topic control's description); that
`?topic=security` opens on Security and `?topic=nope` on Sales; that the count shows from 1,800
characters and Send refuses 2,001, keeping the text; that the bar stays pinned at the top after
scrolling; and that a card differs between the light and the dark theme.
`apps/preview/e2e/careers.spec.ts` (59 tests) checks the Careers pages. `/careers` and each of the
eight roles' pages answer 200 with one `h1` (the role's title on a role's page) and no console
error, and an unknown role answers 404; neither page scrolls sideways at 375 or 768px, each marks
Careers as the one current Site link, and a card's background differs between the light and the dark
theme on both. On the openings page it checks that the hero's "See 8 open roles", at 1440×700, moves
to `#open-roles` with the roles' heading below the bar and the section focused, the next Tab
reaching the search box, and that a filter then keeps the hash, "All teams" again leaves
`/careers#open-roles`, and a filter set again gives an address that, reloaded, opens filtered at
the roles; that the overlay bar is clear over the hero and solid after it; that the stats band
overlaps the hero's foot; that at 1440 the three filters are one row of one height with
the search box the widest, and at 375 the search box sits above the two selects, all one height;
that at 1440 and at 768 each control has its label line just above it and in its column (the count
above the search box, "Team" and "Location" above their selects), with the same gap above each, the
three lines on one top in one look (the count's font size, weight, line height and colour are the
selects' labels') and the three controls on one top with one height, and at 375 the count sits
above the search box, the search box above the two labels and each label above its select; that
"Clear filters", at 1440 and at 375, sits on the count's line after the count and above the search
box, its right edge within a pixel of the search box's and, at 1440, left of the Team column, and
that the count, the search box, the Team select and the first team heading do not move when it
appears;
that a click on the magnifier focuses the search box; that a role's pay band is at the end of its
row at 1440 and under its line at 375; that typing narrows the list key by key, keeping focus and
every character, while the address follows (`?q=`) without a history entry; that each select narrows
the list and writes `?team=` or `?location=` without a history entry; that "Clear filters" resets
all three, empties the query and focuses the search box; that a filtered address loads applied and
`?team=nope` loads as all teams; that the empty result offers one "Clear filters", which brings
every role back; that the closing band's "Write to us" opens Contact's side-by-side layout with
"Something else" chosen; that a row opens its role's page; that the bar's Careers link clears the
filters and the query; that Back from a role brings the filtered list back; that Back from a role
reached after the hero's link brings the openings page back at `/careers#open-roles` with all eight
roles; and that Forward, after Back from the hero's link and a search, brings back
`/careers#open-roles` with all eight roles and an empty search box (the test waits until Next's
router has the hero link's entry before pressing Back, as a person's Back always comes later). On a
role's page it checks that at 1440 the summary card is in the second column and stays the same
distance below the bar while the text scrolls, and at 375 comes before the text; that its button is
the card's width at 375 and 1440 and its own width at 768; that the button, by a click and by Enter
at 1440 and at 375, with Full name starting under the bar (wholly at 375), moves to `#apply` and
puts focus in Full name wholly below the bar, the card below the bar too (the click is dispatched
to the button, so it does not depend on where the pinned card is at the page's foot; the crumbs'
Back test below and the after-a-send test click it with the pointer); that the crumbs lead back;
and that Back from the openings page, reached through the crumbs after the button, brings the role
back at `#apply`. On the apply form it checks that an empty Send at 1440 and at 375, with Full name
wholly hidden under the bar and nothing validated before, names the four missing fields (each also
as its field's description, the CV's on the drop zone), marks four controls invalid and focuses
Full name wholly below the bar; that a Full name typed in, emptied and left with Tab keeps the
border colour of a required field not yet touched and shows no message (no red before Send); that a
PDF picked through the zone's file chooser shows its row (its size, "Replace" and a remove button)
in place of the zone, with the rule still shown; that with a file chosen, a file one byte over 5 MB
and a zip picked through "Replace" are each refused with the sentence while the chosen file stays
("Replace" described by the chosen file's name, the first sentence, then the rule), and a Word file
then takes its place; that removing the chosen file brings the zone back, focused; that a refused
and an accepted file dropped on the chosen file's row are both taken by the page (no navigation),
the refused one with the sentence and the accepted one in the chosen file's place, with everything
typed kept; that a send with "fail" in the name, at 1440 and at 375, pressed with the top of the
form out of sight, shows a disabled "Sending" button (the page's clock paused) and then the alert,
named by the mock's sentence, focused and wholly in view below the bar, with every value and the
file kept, and a corrected name then sends; that a good send at 1440 and at 375 focuses
"Application sent" below the bar, the form, its heading and its line gone, with the three lines in
the status region and Role and CV in the summary; that after a send the summary card's button
focuses the confirmation's heading and "See all open roles" leads back to `/careers`; and that a
double click on Send sends once. The blog, forum and starter specs each check that at 375px "Open
menu" opens a dialog named "Menu" holding every link of the page's navigation, in order, and that
Escape closes it and returns focus to the button (the blog's also that the drawer's header row is as
tall as the bar); the smoke spec checks that the preview panel's trigger hides while a modal drawer
is open and stays on the auth pages' non-modal drawer. The specs share `apps/preview/e2e/helpers.ts`
(`hydrated`, `open`, `watchErrors`, `settledBorderColor`, `barOverhang` and, for new specs,
`guardErrors`), and `apps/preview/e2e/starters.spec.ts` covers the three starter routes: the console
starter in fill mode (`/blank/fill`) and the standalone starters (`/blank/site`, `/blank/site-fill`).
The screenshot gallery uses 3100 too, so the two cannot run at the same time.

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
waiting for "Message sent") viewport-only. And the Careers family: a phone shot of each page, and
viewport-only shots of the filtered list and the empty result (scrolled to "Open roles") and of the
apply form after an empty Send, with a CV chosen, with a file refused and once sent (scrolled to the
apply card); a file is given to the form's hidden file input (`setInputFiles`). After the run,
`gallery/write-index.ts` rewrites `docs/gallery/README.md` from the manifest, so the README is
generated (Prettier ignores it) and the manifest is the only place to edit. Under such a shot the
README says "phone, 375×812" (a viewport narrower than `md`, 768px; a wider one gives only its size)
or "viewport only", and a phone shot's thumbnail is shown at its own width rather than scaled up.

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

The CI workflow (`.github/workflows/ci.yml`) runs seven jobs:

- `check`: install, `pnpm lint`, `pnpm format:check`, `pnpm typecheck`, `pnpm test`, then the
  quick release check (`node scripts/release/check.mjs pack-check`)
- `consumer`: after `check`, the full release check (`node scripts/release/consumer-check.mjs`,
  see Testing). Its app installs from the npm registry, so the job needs network access; its
  checkout leaves no token in the git config (`persist-credentials: false`)
- `e2e`: `pnpm build`, `pnpm e2e:install`, `pnpm test:e2e`
- `container`: builds the image with the Containerfile for `linux/amd64` and `linux/arm64`, each on a
  runner of that architecture (Docker Buildx). On a push to `main` each build is pushed to GHCR by
  digest
- `container-merge`: on a push to `main`, joins the two digests into one multi-platform image at
  `ghcr.io/<owner>/<repository>` (lowercased), tagged `main`, the commit hash (short and long) and
  `latest`
- `pages-build`: the static export with `NEXT_OUTPUT=export` and
  `NEXT_PUBLIC_BASE_PATH=/kemo-design-system`, then
  `pnpm --filter @kemo/preview --fail-if-no-match test:e2e:pages`. On a push to `main` it also
  uploads `apps/preview/out` as the Pages artifact
- `pages-deploy`: on a push to `main`, after `check`, `e2e` and `pages-build`, deploys that artifact
  to the `github-pages` environment

Pull requests build and check the export and build the image for both platforms, but publish
neither. The checks, both builds of the preview and a single-platform image can be reproduced
locally with `make`.

A second workflow, `.github/workflows/release.yml`, publishes `@kenmoini/ui`. It runs on a push of a
tag `vX.Y.Z` (or `vX.Y.Z-pre.N`) and on a manual run, which is always a dry run; a pull request or a
branch push never starts it. Its jobs: `verify` (on a tag, the tagged commit is on `main` and the tag
names the package's version; then the check chain), `pack` (one `pnpm pack`, the tarball rules, the
tarball's integrity recorded; on a later attempt of the run, a guard that fails before uploading when
an earlier attempt's tarball holds other bytes or, with no earlier tarball left, when an earlier
attempt's `publish-github` or `stage-npm` job succeeded, or did not complete, on a tag push; the
tarball uploaded as an artifact, then the full consumer check on a copy), `publish-github` (GitHub
Packages) and `stage-npm` (staged on npm, for the owner to approve), each with npm 11.19.1, and, on
a tag, `release` (the GitHub release). Its actions are pinned to the same SHAs as `ci.yml`'s, every
checkout leaves no token in the git config, and it restores no cache. [Releasing](releasing.md)
describes it, the one-time setup and how to cut, approve and retry a release.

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

| Command            | What it does                                                                                               |
| ------------------ | ---------------------------------------------------------------------------------------------------------- |
| `make pages-build` | Builds the export under `PAGES_BASE_PATH` (default `/kemo-design-system`) into `apps/preview/out`          |
| `make pages-serve` | Serves `apps/preview/out` on port 3101 the way Pages does: `http://localhost:3101/kemo-design-system/`     |
| `make pages-e2e`   | `make pages-build`, then the smoke suite (`pnpm --filter @kemo/preview --fail-if-no-match test:e2e:pages`) |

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
and marks Contact current (the address is under the link's href), that
`/careers/?team=engineering` opens with Engineering chosen and "3 of 8 roles" once the browser has
read the query, and choosing Europe writes `/careers/?team=engineering&location=europe` under the
base path and shows "2 of 8 roles", then "Clear filters" writes `/careers/` (the base path and the
trailing slash kept) and shows "8 open roles", that a role's page
(`/careers/senior-platform-engineer/`) loads with its `h1` and marks Careers, and only Careers,
current, that Careers in that navigation leads from `/about/` to `/careers/` and its `h1`, that the
forum search reads `?q=`, that a created topic and a created Deployment open on their placeholder
pages (the Deployment's YAML tab showing the editor), that "Edit YAML" in the Deployments list's
row menu opens a created Deployment on its YAML tab, that the error boundary and an unknown address
(a 404 with the not-found page) render, that no link in the pages or the preview panel leaves the
base path, and that a reference image on `/components/data-display/` loads. Each test also fails on
a console error. The suite and its Playwright config read the base path from the `PAGES_BASE_PATH`
environment variable, which `make pages-e2e` sets from the Makefile's value and which defaults to
`/kemo-design-system`; the workflow writes the base path out in full, so changing `PAGES_BASE_PATH`
means changing the workflow too.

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
