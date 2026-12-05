# The preview on GitHub Pages

Date: 2026-12-05. Status: waiting for the owner's approval. The owner chose the placeholder page for created
items; everything under "Our calls" was decided by the author of this document, not by the owner.

## Intent

The preview app is only reachable by running it locally or pulling the container. The owner wants it hosted on
GitHub Pages, in place before the next example family is built, so each family that lands is public as soon as
it is pushed. The repo is public, so the site is served at `https://kenmoini.github.io/kemo-design-system/`.

Pages serves static files under a sub-path. The preview is built today as a Node server (`output: 'standalone'`)
at the root of its host. This work adds a second build of the same app: a static export under a base path.

## Goals, non-goals, anti-goals

Goals:

- Every push to `main` that passes CI publishes the preview to Pages.
- Every demo that works in the container works on Pages, including creating a forum topic and a Deployment.
- A pull request that breaks the static build fails CI before it merges.
- The container build, the dev loop and the existing e2e suite keep working as they do now.

Non-goals: preview deployments for pull requests, a custom domain, replacing the container, versioned copies
of the site.

Anti-goal: demo behaviour that differs between the two builds. The route code is the same in both; only the
build configuration differs.

## Constraints

- A static export has no server. Next refuses `dynamicParams = true`, `dynamic = 'force-dynamic'` and server
  reads of `searchParams` in an export (`apps/preview/node_modules/next/dist/docs/01-app/02-guides/static-exports.md`).
- Next applies the base path to its own links, router calls and redirects. It does not apply it to plain
  `src` and `href` strings.
- Pages answers `/x` with `x.html` and answers an unknown URL with `404.html` and status 404. Next's export
  writes both.
- The owner's `next dev` holds :3000 and the e2e suite holds :3100.

## Approaches

For items created during a visit (a forum topic, a Deployment), which today get a URL the server renders on
demand:

1. **A placeholder page (chosen by the owner).** One extra static page per route; a created item is opened
   there with its name in the query. Everything works and the demo state survives. Created items have a
   different URL shape from seeded ones.
2. **Keep the URL shape and restore from the 404 page.** Save the demo state to `sessionStorage` and have
   `404.html` recognise the URL. The URLs stay the same, but every create is a full page load, a working page
   answers with status 404, and there is much more code.
3. **Leave created items broken on Pages.** Rejected: it fails the second goal.

For how the two builds relate: one code path for both (chosen, our call) or route code that branches on the
build. One code path means the existing 301 e2e tests cover what Pages serves.

## The design

### Two builds from one config

`apps/preview/next.config.ts` reads two environment variables. With neither set, the build is what it is today.

| Variable                | Default      | Pages build                                     |
| ----------------------- | ------------ | ----------------------------------------------- |
| `NEXT_OUTPUT`           | `standalone` | `export` (writes `apps/preview/out`)            |
| `NEXT_PUBLIC_BASE_PATH` | empty        | `/kemo-design-system`, set as Next's `basePath` |

### Route changes (both builds)

| Route                                             | Today                                          | After                                                                                                   |
| ------------------------------------------------- | ---------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| `/forum/[variant]` and `/forum/[variant]/new`     | The server reads `?q=` and `?category=`        | The demo component reads them in the browser (`useSearchParams` under `Suspense`)                       |
| `/forum/[variant]/t/[slug]`                       | `dynamicParams = true`, any slug renders       | Seeded slugs only                                                                                       |
| `/forum/[variant]/t` (new)                        |                                                | The placeholder: renders the topic named by `?slug=`                                                    |
| `/deployments/[cluster]/[namespace]/[name]/[tab]` | Any name renders                               | Seeded Deployments only                                                                                 |
| `/deployments/created` (new)                      |                                                | The placeholder: renders the Deployment named by `?cluster=&namespace=&name=`, with `&tab=yaml\|events` |
| `/errors/throw`                                   | `force-dynamic` layout, throws on every render | Renders nothing in the build and throws in the browser; the layout is removed                           |

Links to a topic or a Deployment go through one helper per family, which returns the seeded URL for a seeded
item and the placeholder URL for any other. The forum's `topicHref`, the composer's landing, the Deployments
list's `detailHref`, the detail page's `tabHref` and the create page's landing all use it.

An unknown name on a placeholder page is a 404 decided in the browser, as the detail pages decide it today.
Reloading a created item's page is a 404 in both builds, as it is today (the state lives in memory).

A helper `withBasePath(path)` in `apps/preview/src/lib` prefixes the six `/reference/*.svg` paths on
`/components/data-display`.

### Checking the static build

- A small static server, `scripts/pages/serve.mjs`, serves `apps/preview/out` under the base path the way Pages
  does (`/x` → `x.html`, unknown → `404.html` with status 404). No new dependency.
- A Pages smoke suite, `apps/preview/e2e-pages/`, with its own Playwright config on :3101, runs against it:
  the home page loads styled and without console errors; a link stays under the base path; `/blog` redirects;
  forum search by `?q=`; creating a topic lands on it; creating a Deployment lands on it and its YAML tab opens;
  `/errors/throw` shows the 500 page; an unknown URL shows the 404 page; a reference image loads.
- Unit tests for the two link helpers, `withBasePath` and the static server.
- `make pages-build`, `make pages-serve` and `make pages-e2e`.

### Publishing

Two jobs added to `.github/workflows/ci.yml`, actions pinned by commit like the rest of the file:

- `pages-build`, on every push and pull request: install, build the library, build the export with the base
  path, run the smoke suite. On a push to `main` it also uploads `apps/preview/out` as the Pages artifact.
- `pages-deploy`, on a push to `main` only, after `check`, `e2e` and `pages-build` pass: deploys the artifact
  (`pages: write`, `id-token: write`, the `github-pages` environment).

One step is the owner's, once, before the first deploy: in the repository's Settings → Pages, set Source to
"GitHub Actions".

### Documentation

A "GitHub Pages" section in `docs/development.md` (the two builds, the variables, the make targets, the
one-time setting, what differs on Pages), a link to the live site in `README.md`, and the changed URLs in
`docs/forum-pages.md` and `docs/deployments-pages.md`.

## Our calls

- The fixes apply to both builds, not only to the export.
- The placeholders are separate static routes (`/forum/[variant]/t`, `/deployments/created`), not a reserved
  slug, so a topic titled "new" cannot collide with one.
- The base path is fixed as `/kemo-design-system` in the workflow and the Makefile. A custom domain later means
  changing that one value.
- The smoke suite is separate from the main e2e suite, because the main suite's absolute paths cannot run under
  a base path. It stays small; the main suite covers behaviour.
- The deploy lives in `ci.yml`, not in a workflow of its own, so it waits for the same checks as the container.
  The workflow cancels a run when a newer push arrives; a cancelled deploy is replaced by the next one.
- No gallery screenshots for the two placeholder routes: they render pages the gallery already has.
- With `?q=` read in the browser, the first HTML of a forum search arrives without the query applied.

## Left to the builder

- The list of server-dependent routes comes from reading the code and Next's guide; no export has been built
  yet. The first build task is to run the export and see what else it refuses. Anything that would change what
  a visitor sees comes back to the owner; the rest is fixed in place and listed at the end.
- Whether `CopyLinkButton` copies a correct URL under the base path for the hrefs the preview passes it.
- The names of the helpers and the layout of the smoke suite.

## Changes after the trial export

A throwaway export was built and driven in a browser before the plan was written. This section overrides the
text above it.

- The list of server-dependent routes is complete: with the four route fixes in place the export builds and
  every route prerenders. The six `/reference/*.svg` paths are the only links that miss the base path.
- The export sets `trailingSlash: true`, so every page is `x/index.html` and its URL ends in `/`. Without it the
  export holds both `forum/boards.html` and a `forum/boards/` folder, and which of the two Pages serves could
  not be confirmed. The container build keeps its URLs. The static server follows suit: `/x/` → `x/index.html`,
  a folder asked for without the slash → 301 to the slash, unknown → `404.html` with status 404.
- `/blog`, `/forum` and `/components` redirect in the browser after the page loads (the redirect travels in the
  page's payload, not in a meta tag). They land under the base path.
- The browser-side query read keeps the exported HTML whole: the `Suspense` fallback is the same page without
  the query, and the query is applied by the time the page reports hydrated.
- `CopyLinkButton` needs no change: it is only given no href or a `#post-…` hash, both resolved against the
  page's own address.
- `/errors/throw` answers 200 instead of 500, because the throw no longer happens in the server render.
- `make pages-build` replaces `apps/preview/.next`, so `next start` (the e2e suite and the gallery) needs a
  `make build` afterwards. `make e2e` and `make gallery` already build first.
