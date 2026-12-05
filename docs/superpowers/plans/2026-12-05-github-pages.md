# The preview on GitHub Pages Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Publish the preview app to GitHub Pages as a static export under `/kemo-design-system`, with every demo
working as it does in the container.

**Architecture:** The route code stops depending on a server (query reads, created items and the throw demo move
to the browser), and that code is the same in both builds. `next.config.ts` then switches between the standalone
build and a static export from two environment variables. A small static server and a Playwright smoke suite
check the exported files; two CI jobs build, check and deploy them.

**Tech Stack:** Next.js 16 App Router (`output: 'export'`), React 19, Vitest (Node), Playwright, `node:test`,
GitHub Actions (`actions/upload-pages-artifact`, `actions/deploy-pages`).

**Spec:** `docs/superpowers/specs/2026-12-05-github-pages-design.md`. Its last section, "Changes after the trial
export", overrides the text above it.

## Global Constraints

- The base path is `/kemo-design-system`. The export uses `trailingSlash: true`; the standalone build does not.
- With `NEXT_OUTPUT` and `NEXT_PUBLIC_BASE_PATH` unset, the build is what it is today.
- No new dependencies.
- The route code is the same in both builds. Nothing in `src/` branches on the build mode; only
  `withBasePath` reads `NEXT_PUBLIC_BASE_PATH`.
- Before writing Next code, read the guide it touches under `apps/preview/node_modules/next/dist/docs/`
  (`apps/preview/AGENTS.md`). This Next has breaking changes.
- One commit per task, on `main`. Stage only the files your task names: another session may be committing to
  the same checkout.
- Never stop the process on :3000. The e2e suite and the gallery use :3100; the Pages smoke suite uses :3101.
- `next build`, `next start` and Playwright need the sandbox disabled.
- Every task ends with `make check` passing (lint with zero warnings, format check, typecheck, unit tests).
- Documentation is written from the code, not from this plan: check every statement against the source.

## Review Focus

1. A placeholder URL with nothing or junk in its query (`/forum/boards/t`, `?slug=nope`, `/deployments/created`,
   `?tab=bogus`): the 404 page, never a blank page or a crash. Tests in Tasks 3 and 4.
2. A reload on a created item's page: the 404 page (the state is gone), as today. Test in Task 3.
3. A link that leaves the site on Pages because its `href` is root-relative without the base path (the 404
   page's action, the panel, status pages). Test in Task 6.
4. A Pages URL typed without its trailing slash (`/kemo-design-system`, `/kemo-design-system/dashboard`):
   reaches the page. Tests in Task 6.
5. A query that needs encoding (`?q=c%2B%2B%20%26%20go`, a created name with a space): read back verbatim.
   Tests in Tasks 1 and 3.

---

### Task 1: The forum reads `?q=` and `?category=` in the browser

**Files:**

- Modify: `apps/preview/src/components/forum/forum-demo.tsx`
- Modify: `apps/preview/src/app/forum/[variant]/page.tsx`
- Modify: `apps/preview/src/app/forum/[variant]/new/page.tsx`
- Test: `apps/preview/e2e/forum.spec.ts`

**Interfaces:**

- Produces: `ForumIndexFromUrl({ variant }: { variant: ForumVariant })` and
  `ForumComposerFromUrl({ variant }: { variant: ForumVariant })`, exported from `forum-demo.tsx`.

- [ ] **Step 1: Write the failing test** in `forum.spec.ts`, next to the existing search tests:

```ts
test('a search URL with encoded characters fills the search field verbatim', async ({ page }) => {
  await page.goto('/forum/boards?q=c%2B%2B%20%26%20go')
  await hydrated(page)
  await expect(
    page.getByRole('main').getByRole('searchbox', { name: 'Search topics' }),
  ).toHaveValue('c++ & go')
})
```

(Use the searchbox locator the neighbouring tests use if its name differs.) It passes today; it pins the
behaviour through the change. The failing check is Step 2.

- [ ] **Step 2: Record the route table before the change**

Run: `pnpm build 2>&1 | grep -E "forum/\[variant\]( |$)|forum/\[variant\]/new"`
Expected: both routes marked `ƒ` (dynamic).

- [ ] **Step 3: Implement.** In `forum-demo.tsx`, each new component is a `Suspense` whose fallback is the
      existing demo with no query (`<ForumIndexDemo variant={variant} />`, `<ForumComposerDemo variant={variant} />`)
      and whose child reads `useSearchParams()`: `q` → `<ForumIndexDemo key={q ?? ''} variant query={q} />`
      (keep the comment about `key` from the route file), `category` → `<ForumComposerDemo variant categoryId={category} />`.
      A missing parameter is `undefined`; a repeated one takes its first value. The two route files drop
      `searchParams` from their props and render the new components.

- [ ] **Step 4: Verify**

Run: `pnpm build 2>&1 | grep -E "forum/(boards|qa)( |$)|forum/boards/new"` → the paths are listed under `●`.
Run: `pnpm --filter @kemo/preview exec playwright test e2e/forum.spec.ts --repeat-each 2` → all pass.
Run: `make check` → passes.

- [ ] **Step 5: Commit** `fix(preview): the forum reads its search and category from the URL in the browser`

---

### Task 2: `/errors/throw` throws in the browser; one `useHydrated`

**Files:**

- Create: `apps/preview/src/lib/use-hydrated.ts`
- Modify: `apps/preview/src/components/forum/forum-demo.tsx`, `apps/preview/src/components/deployments/deployment-detail-demo.tsx` (import it; delete their copies)
- Modify: `apps/preview/src/app/errors/throw/page.tsx`
- Delete: `apps/preview/src/app/errors/throw/layout.tsx`
- Modify: `docs/status-pages.md` (where it describes `/errors/throw`)
- Test: `apps/preview/e2e/smoke.spec.ts` (`error boundary uses the status page`)

**Interfaces:**

- Produces: `useHydrated(): boolean` from `@/lib/use-hydrated` (false on the server and while hydrating, true
  after; the `useSyncExternalStore` body the two demo files have today).

- [ ] **Step 1: Change the test.** In `error boundary uses the status page`: remove the
      `status of 500 (Internal Server Error)` entry and its comment from `expected`, and assert the document's
      status: `const response = await page.goto('/errors/throw')`, `expect(response?.status()).toBe(200)`.

- [ ] **Step 2: Run it** against the current build: `pnpm --filter @kemo/preview exec playwright test e2e/smoke.spec.ts -g "error boundary"` → FAIL (status 500).

- [ ] **Step 3: Implement.** The page stays a client component: `if (useHydrated()) throw new Error('Preview: intentional render error')`, else `return null`. Rewrite its comment (the build renders nothing; the browser throws; "Try again" throws again).

- [ ] **Step 4: Verify**

Run: `pnpm build 2>&1 | grep "errors/throw"` → `○ /errors/throw`.
Run: the Step 2 command, then `pnpm --filter @kemo/preview exec playwright test e2e/forum.spec.ts e2e/smoke.spec.ts -g "404|unknown|error boundary"` → pass.
Run: `make check` → passes.

- [ ] **Step 5: Commit** `fix(preview): /errors/throw throws in the browser only; one useHydrated`

---

### Task 3: Created forum topics open on a placeholder page

**Files:**

- Create: `apps/preview/src/lib/forum-hrefs.ts`, `apps/preview/src/lib/forum-hrefs.test.ts`
- Create: `apps/preview/src/app/forum/[variant]/t/page.tsx`
- Modify: `apps/preview/src/app/forum/[variant]/t/[slug]/page.tsx`
- Modify: `apps/preview/src/components/forum/forum-demo.tsx`
- Modify: `docs/forum-pages.md` (the "In the preview" paragraph)
- Test: `apps/preview/e2e/forum.spec.ts`

**Interfaces:**

- Consumes: `useHydrated` (Task 2); `forumSlugs` from `@/lib/mock-forum`.
- Produces: `forumIndexHref(variant: ForumVariant): string`, `forumTopicHref(variant: ForumVariant, slug: string): string`
  from `@/lib/forum-hrefs`; `ForumCreatedTopicDemo({ variant })` from `forum-demo.tsx`.

- [ ] **Step 1: Write the failing unit test** (`forum-hrefs.test.ts`):

```ts
expect(forumTopicHref('boards', 'schema-browser-crd')).toBe('/forum/boards/t/schema-browser-crd')
expect(forumTopicHref('qa', 'my-new-topic-1')).toBe('/forum/qa/t?slug=my-new-topic-1')
expect(forumTopicHref('boards', 'a b&c')).toBe('/forum/boards/t?slug=a+b%26c')
expect(forumIndexHref('discussions')).toBe('/forum/discussions')
```

- [ ] **Step 2: Run** `pnpm --filter @kemo/preview test -- forum-hrefs` → FAIL (module missing).

- [ ] **Step 3: Implement `forum-hrefs.ts`.** A slug in `forumSlugs` gets its own page; any other gets
      `/forum/{variant}/t?` + `new URLSearchParams({ slug })`. Run Step 2 again → PASS.

- [ ] **Step 4: Change the e2e tests** in `forum.spec.ts`:
  - `an unknown topic shows the 404 page once hydrated` → rename to `an unknown topic is a 404`; expect status
    404 and the heading; declare the browser's 404 console error as expected the way `smoke.spec.ts` does for
    `/this-does-not-exist`.
  - `create a topic, land on it…`: the URL is `new RegExp(`/forum/${variant}/t\\?slug=[a-z0-9-]+-\\d+$`)`.
  - Add, for `boards`: after creating a topic, `page.reload()` + `hydrated` → the heading "There's nothing at
    this address." is visible.
  - Add: `/forum/boards/t` and `/forum/boards/t?slug=nope` each show that heading once hydrated (status 200).
  - Add: `/forum/nope/t?slug=x` answers 404.

- [ ] **Step 5: Implement the routes.**
  - `t/[slug]/page.tsx`: `export const dynamicParams = false`; rewrite the comment above it.
  - `t/page.tsx`: `generateStaticParams` over `forumVariants`, an unknown variant is `notFound()`, metadata
    title `'Topic'`, renders `<ForumCreatedTopicDemo variant={variant} />`.
  - `ForumCreatedTopicDemo`: `Suspense` with a `null` fallback around a child that reads `slug` from
    `useSearchParams()`; no slug → `notFound()` once `useHydrated()` is true, `null` before; otherwise
    `<ForumTopicDemo variant slug />` (which already 404s an unknown slug).
  - `forum-demo.tsx`: `indexHrefOf` and `topicHrefOf` are replaced by the helpers everywhere, including the
    composer's `router.push`. Update the `ForumTopicDemo` comment.

- [ ] **Step 6: Verify**

Run: `pnpm build && pnpm --filter @kemo/preview exec playwright test e2e/forum.spec.ts` → all pass.
Run: `make check` → passes.

- [ ] **Step 7: Commit** `feat(preview): a topic created in the visit opens at /forum/<variant>/t?slug=`

---

### Task 4: Created Deployments open on a placeholder page

**Files:**

- Create: `apps/preview/src/lib/deployment-hrefs.ts`, `apps/preview/src/lib/deployment-hrefs.test.ts`
- Create: `apps/preview/src/app/deployments/created/page.tsx`
- Modify: `apps/preview/src/app/deployments/[cluster]/[namespace]/[name]/[[...tab]]/page.tsx`
- Modify: `apps/preview/src/components/deployments/deployments-demo.tsx` (`detailHref`),
  `deployment-detail-demo.tsx` (`tabHref`, new `DeploymentCreatedDemo`), `deployment-create-demo.tsx` (the landing)
- Modify: `docs/deployments-pages.md` (the "In the preview" paragraph)
- Test: `apps/preview/e2e/smoke.spec.ts`

**Interfaces:**

- Consumes: `useHydrated` (Task 2); `deployments`, `clusters` from `@/lib/mock-deployments`; `DeploymentTab` from `@kemo/ui`.
- Produces: `deploymentHref(id: string, tab: DeploymentTab = 'overview'): string` from `@/lib/deployment-hrefs`,
  where `id` is the state's key `{cluster}/{namespace}/{name}`; `DeploymentCreatedDemo()` from `deployment-detail-demo.tsx`.

- [ ] **Step 1: Write the failing unit test** (`deployment-hrefs.test.ts`):

```ts
const seeded = 'prod-us-east/checkout/checkout-api'
expect(deploymentHref(seeded)).toBe('/deployments/prod-us-east/checkout/checkout-api')
expect(deploymentHref(seeded, 'yaml')).toBe('/deployments/prod-us-east/checkout/checkout-api/yaml')
const created = 'prod-us-east/checkout/my-api'
expect(deploymentHref(created)).toBe(
  '/deployments/created?cluster=prod-us-east&namespace=checkout&name=my-api',
)
expect(deploymentHref(created, 'events')).toBe(
  '/deployments/created?cluster=prod-us-east&namespace=checkout&name=my-api&tab=events',
)
```

- [ ] **Step 2: Run** `pnpm --filter @kemo/preview test -- deployment-hrefs` → FAIL (module missing).

- [ ] **Step 3: Implement `deployment-hrefs.ts`.** Seeded ids are the `{cluster}/{namespace}/{name}` of every
      entry in `deployments`. Run Step 2 again → PASS.

- [ ] **Step 4: Change the e2e tests** in `smoke.spec.ts` (find them with `grep -n "deployments/new\|Create deployment" e2e/smoke.spec.ts`):
  - Every assertion on the URL of a Deployment created in the test expects
    `/deployments/created?cluster=…&namespace=…&name=…` (and `&tab=yaml` / `&tab=events` on its tabs).
  - A test that loads an unknown name on a seeded cluster and namespace expects status 404 and declares the
    browser's 404 console error.
  - Add: create a Deployment, open its YAML tab and its Events tab from the tab strip, and return to Overview;
    the heading stays the new name throughout.
  - Add: `/deployments/created`, `/deployments/created?cluster=prod-us-east&namespace=checkout&name=nope` and
    `…&name=checkout-api&tab=bogus` each show "There's nothing at this address." once hydrated.

- [ ] **Step 5: Implement the routes.**
  - The detail route: `export const dynamicParams = false`; fix the comment on `resolve` (the name is now
    checked by the route for seeded pages).
  - `created/page.tsx`: static, metadata title `'Deployment'`, renders `<DeploymentCreatedDemo />`.
  - `DeploymentCreatedDemo`: `Suspense` with a `null` fallback around a child that reads `cluster`,
    `namespace`, `name` and `tab` from `useSearchParams()`. Once hydrated it is `notFound()` when any of the
    three is missing, when the cluster does not have the namespace, or when `tab` is present and is not `yaml`
    or `events`; otherwise `<DeploymentDetailDemo cluster namespace name tab />`.
  - `detailHref`, the detail page's `tabHref` and the create page's `router.push` use `deploymentHref`. Rewrite
    the `DeploymentDetailDemo` comment (Next no longer renders unknown names on demand).

- [ ] **Step 6: Verify**

Run: `pnpm build && pnpm test:e2e` → the whole suite passes.
Run: `make check` → passes.

- [ ] **Step 7: Commit** `feat(preview): a Deployment created in the visit opens at /deployments/created`

---

### Task 5: The export build

**Files:**

- Modify: `apps/preview/next.config.ts`
- Create: `apps/preview/src/lib/base-path.ts`, `apps/preview/src/lib/base-path.test.ts`
- Modify: `apps/preview/src/app/components/data-display/page.tsx` (six `/reference/slide-N.svg` paths)
- Modify: `.gitignore`, `.prettierignore`, `.containerignore` (add `**/out`), `eslint.config.mjs` (`'**/out/**'` in `globalIgnores`), `package.json` (`clean` also prunes `out`)
- Modify: `Makefile`

**Interfaces:**

- Produces: `withBasePath(path: string): string` from `@/lib/base-path`; `make pages-build` (writes
  `apps/preview/out`); the Makefile variable `PAGES_BASE_PATH ?= /kemo-design-system`.

- [ ] **Step 1: Write the failing unit test** (`base-path.test.ts`, with `vi.stubEnv` / `vi.unstubAllEnvs`):

```ts
expect(withBasePath('/reference/slide-1.svg')).toBe('/reference/slide-1.svg') // variable unset
vi.stubEnv('NEXT_PUBLIC_BASE_PATH', '/kemo-design-system')
expect(withBasePath('/reference/slide-1.svg')).toBe('/kemo-design-system/reference/slide-1.svg')
```

- [ ] **Step 2: Run** `pnpm --filter @kemo/preview test -- base-path` → FAIL (module missing).

- [ ] **Step 3: Implement `withBasePath`** (it reads `process.env.NEXT_PUBLIC_BASE_PATH` when called; Next
      inlines it at build time) and use it for the six paths. Run Step 2 again → PASS.

- [ ] **Step 4: Implement the config.** `NEXT_OUTPUT`: unset or `standalone` → `output: 'standalone'`; `export`
      → `output: 'export'` and `trailingSlash: true`; any other value throws an error naming the two values.
      `NEXT_PUBLIC_BASE_PATH` (default empty) → `basePath`; a non-empty value that does not start with `/` or that
      ends with `/` throws. Makefile: `pages-build: ## Build the static export for GitHub Pages (apps/preview/out)`
      runs `NEXT_OUTPUT=export NEXT_PUBLIC_BASE_PATH=$(PAGES_BASE_PATH) $(PNPM) build`.

- [ ] **Step 5: Verify the export**

Run: `make pages-build` → exits 0; the route table has no `ƒ` row.
Run: `cd apps/preview/out && ls index.html 404.html forum/boards/t/index.html deployments/created/index.html errors/throw/index.html` → all exist.
Run: `grep -c 'src="/kemo-design-system/reference/' apps/preview/out/components/data-display/index.html` → more than 0; `grep -c 'src="/reference/' …` → 0.
Run: `git status --short` → `out` is not listed.

- [ ] **Step 6: Verify the standalone build is unchanged**

Run: `make build && pnpm test:e2e` → the whole suite passes.
Run: `make check` → passes.

- [ ] **Step 7: Commit** `feat(preview): a static export build under a base path (make pages-build)`

---

### Task 6: A Pages-like static server and the smoke suite

**Files:**

- Create: `scripts/pages/serve.mjs`, `scripts/pages/serve.test.mjs`
- Modify: `package.json` (`test:scripts` also runs `scripts/pages/*.test.mjs`)
- Create: `apps/preview/playwright.pages.config.ts`, `apps/preview/e2e-pages/pages.spec.ts`
- Modify: `apps/preview/package.json` (`"test:e2e:pages": "playwright test -c playwright.pages.config.ts"`),
  `apps/preview/tsconfig.json` (include `e2e-pages/**/*.ts`, `playwright.pages.config.ts`)
- Modify: `Makefile`

**Interfaces:**

- Consumes: `make pages-build` and `PAGES_BASE_PATH` (Task 5).
- Produces: `createPagesServer({ root, basePath }: { root: string; basePath: string }): http.Server` and the CLI
  `node scripts/pages/serve.mjs <root> --base <path> --port <n>`; `make pages-serve` (serves on :3101),
  `make pages-e2e` (`pages-build`, then the smoke suite).

The server's rules, for `GET` and `HEAD` (anything else is 405):

| Request path                                                         | Answer                                                                      |
| -------------------------------------------------------------------- | --------------------------------------------------------------------------- |
| Outside the base path                                                | 404 with `404.html`                                                         |
| A file that exists                                                   | 200, with a content type for html, js, css, svg, txt, json, woff2, png, ico |
| Ends in `/` and `index.html` is there                                | 200 with it                                                                 |
| `{path}.html` exists                                                 | 200 with it                                                                 |
| A folder (or the bare base path), no `/`                             | 301 to the path with `/`, keeping the query                                 |
| Anything else, or a path that leaves the root (`..`, encoded or not) | 404 with `404.html`                                                         |

- [ ] **Step 1: Write the failing server tests** (`node:test`, a temp folder holding `index.html`, `404.html`,
      `dashboard/index.html`, `a.txt`, `reference/x.svg`), one test per table row, plus:

```js
// base path '/site', root = the fixture
assert.equal((await get('/site')).status, 301) // location: /site/
assert.equal((await get('/site/dashboard?x=1')).headers.get('location'), '/site/dashboard/?x=1')
assert.equal((await get('/site/%2e%2e/secret')).status, 404)
assert.equal((await get('/dashboard/')).status, 404) // outside the base path
```

- [ ] **Step 2: Run** `pnpm test:scripts` → FAIL (module missing). **Step 3: Implement `serve.mjs`** → PASS.

- [ ] **Step 4: Write the smoke suite.** `playwright.pages.config.ts`: `testDir: './e2e-pages'`, Desktop
      Chrome, `baseURL: 'http://localhost:3101'`, `webServer` = the CLI on `out` with `--base /kemo-design-system
--port 3101`, `reuseExistingServer: false`. The spec defines `const BASE = '/kemo-design-system'`, reuses
      `hydrated` and `guardErrors` from `../e2e/helpers`, and has these tests:
  - the home page loads, is styled (the `body` font family is DM Sans) and logs no error;
  - `${BASE}` and `${BASE}/dashboard` (no trailing slash) reach the home page and the dashboard;
  - `${BASE}/blog/` lands on `${BASE}/blog/editorial-list/`;
  - a panel link navigates client-side and the URL stays under `BASE`;
  - `${BASE}/forum/boards/?q=crd` shows the search field holding `crd`;
  - create a forum topic (the fields `e2e/forum.spec.ts` fills) → its heading shows, the URL contains `/forum/boards/t/?slug=`;
  - create a Deployment with the starter template → its heading shows; the YAML tab opens the editor;
  - `${BASE}/errors/throw/` shows "Something went wrong on our side." (declare the intentional error);
  - `${BASE}/nope/` answers 404 and shows "There's nothing at this address." (declare the 404);
  - on the home page, the 404 page, `${BASE}/forum/boards/t/schema-browser-crd/` and
    `${BASE}/deployments/prod-us-east/checkout/checkout-api/`: no `a[href^="/"]` has an `href` outside `BASE`;
  - on `${BASE}/components/data-display/`, the first `img[src*="/reference/"]` has `naturalWidth > 0`.

- [ ] **Step 5: Run** `make pages-e2e` → every test passes. A failure that shows a real defect under the base
      path is fixed in this task (and listed in the report); a link found outside `BASE` is fixed where it is built.

- [ ] **Step 6: Verify the rest still holds:** `make build && pnpm test:e2e` → passes; `make check` → passes.

- [ ] **Step 7: Commit** `test(preview): a Pages-like static server and a smoke suite for the export`

---

### Task 7: Publish from CI; documentation

**Files:**

- Modify: `.github/workflows/ci.yml`
- Modify: `docs/development.md` (the CI section; a new "GitHub Pages" section before "Container")
- Modify: `README.md` (a link to `https://kenmoini.github.io/kemo-design-system/` near the top; the Development row of the guide table)

**Interfaces:**

- Consumes: `NEXT_OUTPUT`, `NEXT_PUBLIC_BASE_PATH` (Task 5); `pnpm --filter @kemo/preview test:e2e:pages` (Task 6).

- [ ] **Step 1: Add two jobs to `ci.yml`**, in the file's style (pinned commits with the version in a comment,
      `timeout-minutes`, the build-order comment):
  - `pages-build` (every push and pull request; `needs: check`): checkout, pnpm, Node, install, `pnpm --filter
@kemo/ui lib`, `pnpm --filter @kemo/preview build` with `env: { NEXT_OUTPUT: export, NEXT_PUBLIC_BASE_PATH:
/kemo-design-system }`, the Playwright version / cache / install steps copied from `e2e`, `pnpm --filter
@kemo/preview test:e2e:pages` with `CI: true`, the report upload on failure (name `playwright-report-pages`),
    then, only `if: github.event_name == 'push' && github.ref == 'refs/heads/main'`:
    `actions/upload-pages-artifact@fc324d3547104276b827a68afc52ff2a11cc49c9 # v5.0.0` with `path: apps/preview/out`.
  - `pages-deploy` (`needs: [check, e2e, pages-build]`, the same `if`): `permissions: { pages: write, id-token:
write }`, `environment: { name: github-pages, url: ${{ steps.deployment.outputs.page_url }} }`, one step
    `actions/deploy-pages@368f82528645a54fb793d4d04e342629a3f51346 # v5.0.1` with `id: deployment`.

  Confirm both commits before using them: `git ls-remote --tags https://github.com/actions/deploy-pages.git v5.0.1`
  (and the same for `upload-pages-artifact` `v5.0.0`) must print the hashes above.

- [ ] **Step 2: Check the workflow parses:** `node -e "const y=require('yaml');const d=y.parse(require('fs').readFileSync('.github/workflows/ci.yml','utf8'));console.log(Object.keys(d.jobs))"`
      run from `packages/ui` (it has `yaml`) with the path adjusted → `check, e2e, container, pages-build, pages-deploy`.

- [ ] **Step 3: Write the documentation** from the code: the two builds and their variables; `make pages-build`,
      `make pages-serve`, `make pages-e2e` and the :3101 port; that `make pages-build` replaces `.next`, so
      `next start` needs `make build` again; the trailing-slash URLs of the export; the placeholder URLs for
      created items; the one-time Pages setting (Source: GitHub Actions); the five CI jobs.

- [ ] **Step 4: Verify:** `make check` → passes (it includes the Prettier check of the workflow and the docs).

- [ ] **Step 5: Commit** `ci: publish the preview to GitHub Pages; docs for the export build`
