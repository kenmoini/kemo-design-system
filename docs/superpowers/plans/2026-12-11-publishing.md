# Publishing `@kenmoini/ui` Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Rename the library to `@kenmoini/ui` and make a tagged commit send one checked tarball to GitHub Packages (published) and npm (staged for the owner's approval).

**Architecture:** A mechanical rename first, proved by the unchanged suites and a same-day gallery baseline. Then the package manifest and what its tarball holds, with the release rules as pure functions in `scripts/release/` under `node --test`. Then a consumer check that installs the packed tarball into a throwaway Panda and Next.js app outside the workspace. Last, a release workflow whose decisions are calls into those tested functions, and the two guides. Nothing in this plan publishes or pushes.

**Tech Stack:** pnpm 12.4 workspaces, Node 24 in CI (`.nvmrc`), npm CLI 11.15 or later for `npm stage publish`, Panda CSS 2.5 (`panda lib`, `designSystem`), Next.js 16, GitHub Actions, Node's test runner for `scripts/`.

**Spec:** `docs/superpowers/specs/2026-12-11-publishing-design.md` (its "Decisions" and "Our calls" are binding). It builds on `docs/consuming.md`, `docs/development.md`, `.github/workflows/ci.yml` and `docs/known-issues.md`.

## Global Constraints

- **Nothing is published and nothing is pushed.** No `npm publish`, `npm stage publish`, `pnpm publish` or `git push` without `--dry-run` against a real registry, by anyone, in any task. No token, secret or email address is written into the repository.
- The published name is `@kenmoini/ui`. The preview app stays `@kemo/preview` (private). Files under `docs/superpowers/` are never edited by the rename. The brand "Kemo" in mock copy stays.
- **Synced files are never hand-edited:** `packages/ui/src/components/ui/**` (except `password-input.tsx`), `src/theme/recipes/**`, `src/theme/colors/**`, `global-css.ts`, `conditions.ts`, `text-styles.ts`. The rename touches no synced file's content except where a file names the package, and then only through the port script if the port script owns that text: check before editing.
- No new npm dependencies in the library, the preview or the root. The consumer check's throwaway app installs what it needs in a temporary folder outside the workspace.
- Workflow actions are pinned by commit SHA with the version in a comment, reusing the SHAs in `.github/workflows/ci.yml`; no third-party action where a CLI on the runner does the job (`gh`, `npm`, `pnpm`, `node`).
- Scripts under `scripts/` follow the house style of `scripts/park-ui` and `scripts/pages`: ES modules, pure functions exported and tested with `node --test` in a `*.test.mjs` beside them, a thin CLI at the bottom, no dependencies beyond Node's standard library.
- **Test first.** Where a task has a "write the failing test" step, write it, run it and keep the failing output for the report before implementing.
- **Docs are written from the source and from the tools' real behaviour**, statement by statement; a reviewer checks each sentence. A claim about npm, GitHub Packages or pnpm is checked against their current documentation or their `--help` output, not memory: npm's publishing rules changed in 2026.
- **Check chain before every commit:** `pnpm --filter @kenmoini/ui lib && pnpm test && pnpm typecheck && pnpm lint && pnpm format:check` (before Task 1's rename lands the filter is `@kemo/ui`).
- **E2E:** `pnpm build && pnpm test:e2e` (built preview on :3100), `make pages-e2e` (:3101; it leaves the export build in `.next`, so run `pnpm build` after it), `make gallery`. These never run at the same time and need the sandbox disabled. A subagent never hands back while a suite it started is still running.
- **The owner's dev server on port 3000 is never stopped, restarted or requested.** Task 1 will break it (the package it serves is renamed under it); that is expected and the controller tells the owner.
- **Visual baseline:** before Task 1 the controller captures the gallery from the pre-phase commit into the plan's workspace. "Unchanged" means byte-identical to that baseline, never to the committed PNGs (known issue T10). Known flappers (`auth/*`, `settings/profile`, `careers/apply-sent`) are re-captured once before a difference is read as a change.
- Stage by explicit path only; one commit per task on `main` unless the task says otherwise. Starting counts: 1,587 library tests, 125 preview, 50 script, 447 e2e, 24 pages-e2e.

## Review Focus

1. **A leftover old name that still works by accident** (a `--filter @kemo/ui` that matches nothing and exits 0; a doc that tells a reader to install the old name; `lib.json` or the lockfile still naming it). Pinned in Task 1.
2. **A tarball that differs from what was checked:** stale generated files, a test fixture shipped, a required file missing, a second pack between check and publish. Pinned in Tasks 2 and 4.
3. **A publish without a tag, or of a version that is not the tag's.** Pinned in Task 4.
4. **A re-run after half a release:** the same bytes already live is success, other bytes under the same version is a failure, and the retry never re-packs. Pinned in Tasks 2 and 4.
5. **The documented consumer steps not working** on a machine that has never seen this workspace: a peer not declared, a TypeScript option not mentioned, a file the manifest points at not shipped. Pinned in Task 3.
6. **A secret in the log or the repository:** a token echoed, written to an `.npmrc` that is committed or uploaded as an artifact. Pinned in Task 4.
7. **An existing page that looks different** apart from the three lines of text that name the package. Pinned by the baseline comparison in Task 1.

---

### Task 1: Rename to `@kenmoini/ui`

**Files:**

- Modify: every tracked file that names `@kemo/ui` outside `docs/superpowers/` (about 110: `packages/ui/package.json`, `apps/preview/**`, both `panda.config.ts`, `apps/preview/next.config.ts`, `Makefile`, `Containerfile`, `.github/workflows/ci.yml`, `eslint.config.mjs` and other tool configs, `README.md`, `docs/*.md`, `docs/gallery/README.md`), `pnpm-lock.yaml` (regenerated), the gallery PNGs whose text changes.

- [ ] **Step 1: List it.** `git grep -n "@kemo/ui" -- . ':!docs/superpowers'` and `git grep -n "kemo/ui\|kemo-ui" -- . ':!docs/superpowers'` (other spellings: `%40kemo`, a tarball name, a path). Put the list in the report, grouped by kind (manifest, import, config, script, doc, visible text).
- [ ] **Step 2: Rename** `@kemo/ui` to `@kenmoini/ui` in every listed file. `pnpm install` regenerates the lockfile and the workspace link; `pnpm --filter @kenmoini/ui lib` regenerates `dist/panda` (check `lib.json`'s `name` and import map). Do not rename `@kemo/preview`.
- [ ] **Step 3: Visible text.** `apps/preview/src/components/reference/data-examples.tsx` (the Clipboard example) and `apps/preview/src/lib/mock-forum.tsx` (two lines) now say `@kenmoini/ui`; `apps/preview/e2e/components.spec.ts` asserts the new clipboard text. No other assertion changes.
- [ ] **Step 4: Prove nothing is left.** The two greps of Step 1 return nothing outside `docs/superpowers/`. `pnpm --filter @kemo/ui lib` must fail or match nothing visibly: confirm what pnpm does with a filter that matches no package, and make sure no script, Makefile target or workflow step can silently do nothing.
- [ ] **Step 5: Run** the check chain, `pnpm build && pnpm test:e2e` (447), `make pages-e2e` (24), `pnpm build`.
- [ ] **Step 6: Gallery.** `make gallery`; compare every PNG with the controller's baseline. Shots that show the renamed text (the reference page with the Clipboard example, the forum pages that show the two lines) differ: open each, confirm the name is the only change, commit them. Everything else must be byte-identical to the baseline and is restored with `git checkout --`.
- [ ] **Step 7: Commit** — `git commit -m "refactor: the library is @kenmoini/ui"`.

### Task 2: The package manifest, the tarball and the release rules

**Files:**

- Create: `scripts/release/rules.mjs`, `scripts/release/rules.test.mjs`, `scripts/release/check.mjs` (the CLI), `packages/ui/README.md`, `packages/ui/CHANGELOG.md`
- Modify: `packages/ui/package.json`, `packages/ui/panda.config.ts` (`exclude`), root `package.json` (`test:scripts` glob), `Makefile`, `.github/workflows/ci.yml` (the `check` job), `docs/development.md`, `docs/known-issues.md` (L10)

**Interfaces:**

- `rules.mjs` exports pure functions, each tested:
  - `tarballProblems(paths: string[], manifest: object, libManifest: object): string[]` — the problems in a packed file list (paths as `tar -tzf` prints them, with the `package/` prefix): a test file or fixture present (`*.test.ts`, `*.test.tsx`, `test-content.tsx`, anything under `src/test/`, the two public-surface guard tests); any of `package/src/index.ts`, `package/styled-system/css/index.js`, `package/dist/panda/lib.json`, `package/dist/panda/preset.mjs`, `package/dist/panda/buildinfo.json`, `package/README.md`, `package/LICENSE`, `package/package.json` missing; `manifest.name` or `libManifest.name` not `@kenmoini/ui`; `manifest.version` not equal to `libManifest.version`; a `scripts.prepack` or a `workspace:` range left in the packed manifest's dependencies. An empty array means the tarball is good.
  - `versionForTag(tag: string): string | null` — `v0.1.0` → `0.1.0`, `v0.2.0-beta.1` → `0.2.0-beta.1`, anything else → `null`.
  - `tagMatchesVersion(tag: string, version: string): boolean`.
  - `distTag(version: string): 'latest' | 'next'` — `next` when the version has a pre-release part.
  - `registryState(live: { integrity?: string } | null, artifactIntegrity: string): 'absent' | 'same' | 'different'`.
- `check.mjs` is the CLI: `node scripts/release/check.mjs tarball <file.tgz>` prints the problems and exits 1 if any; `… tag <tag>` checks the tag against `packages/ui/package.json`; `… dist-tag <version>` prints the tag; `… integrity <file.tgz>` prints the `sha512-…` integrity string npm uses; `… state <registry-json-or-empty> <file.tgz>` prints `absent`, `same` or `different`. `--quick` packing is `node scripts/release/check.mjs pack-check`: it runs `pnpm pack` for `packages/ui` into a temporary folder and applies `tarball`.
- `packages/ui/package.json`: `version` `0.1.0`; `description`; `license` `MIT`; `keywords`; `homepage` `https://kenmoini.github.io/kemo-design-system/`; `bugs`; `repository` `{ "type": "git", "url": "git+https://github.com/kenmoini/kemo-design-system.git", "directory": "packages/ui" }`; `publishConfig` `{ "access": "public" }`; `files` without tests and fixtures; `scripts.prepack` `panda codegen && panda lib`; `peerDependencies`: `react` and `react-dom` `>=19`, `@pandacss/dev`, `@pandacss/preset-base` and `@pandacss/preset-panda` `^2.5.0`.

- [ ] **Step 1: Write the failing tests** for the five functions: a good list passes; each kind of test file or fixture is caught and named; each required file's absence is caught; a wrong name in either manifest; mismatched versions; a leftover `workspace:` range; tags `v0.1.0`, `v1.2.3-rc.1`, `0.1.0`, `vfoo`, `v1.2`; `distTag` for `0.1.0`, `1.0.0`, `0.2.0-beta.1`, `1.0.0-rc.0`; `registryState` for `null`, the same hash, another hash, a live entry with no hash.
- [ ] **Step 2: Run** `node --test scripts/release/` — Expected: FAIL.
- [ ] **Step 3: Implement** `rules.mjs` and `check.mjs`; add `scripts/release/*.test.mjs` to the root `test:scripts`.
- [ ] **Step 4: The manifest.** Make the changes above. Find the `files` patterns with `pnpm pack --dry-run` until `pack-check` passes; add the fixtures to Panda's `exclude` and confirm `dist/panda/buildinfo.json` no longer lists them, and that the preview's build and the e2e suite still pass (a fixture's styles must not have been the only source of a class a real page uses).
- [ ] **Step 5: `README.md` and `CHANGELOG.md`** in `packages/ui`, written from the result (the changelog's `0.1.0` entry says what the package contains and that it was renamed from the unpublished `@kemo/ui`).
- [ ] **Step 6: Wire it.** `make release-check-quick` runs `pack-check`; the CI `check` job runs it after the tests. `docs/development.md` gains both; `docs/known-issues.md` L10 is removed (the peer range now says what is tested).
- [ ] **Step 7: Run** the check chain, `pnpm build && pnpm test:e2e`, `make pages-e2e`, `pnpm build`. Report the tarball's file count and size before and after.
- [ ] **Step 8: Commit** — `git commit -m "feat(release): @kenmoini/ui 0.1.0 packs clean, with the release rules under test"`.

### Task 3: The consumer check

**Files:**

- Create: `scripts/release/consumer-check.mjs`, `scripts/release/consumer-check.test.mjs`, `scripts/release/fixture/` (the throwaway app's template files)
- Modify: `Makefile`, `.github/workflows/ci.yml` (a job of its own), `docs/development.md`, `eslint.config.mjs` and `.prettierignore` only if the fixture needs to be excluded from lint or format (say why)

**Interfaces:**

- Consumes `rules.mjs` and `check.mjs` from Task 2.
- `node scripts/release/consumer-check.mjs [<file.tgz>]`: with no argument it packs `packages/ui` first. It applies `tarballProblems`, copies `scripts/release/fixture/` to a new temporary folder outside the repository, writes the tarball's absolute path into the fixture's `package.json` as the `@kenmoini/ui` dependency, and then in that folder: installs; runs `panda codegen` and `panda cssgen`; asserts the stylesheet has a rule for a recipe variant the fixture uses and for an atomic class that only the library's own source uses (so the manifest's build info reached the consumer); runs `tsc --noEmit` with the fixture's `tsconfig.json`; runs `next build`. It prints each step's name and duration, stops at the first failure with that step's output, and removes the temporary folder unless `--keep` is given.
- The fixture is the consuming guide's app, no more: `package.json` (the library, `react`, `react-dom`, `next`, `@pandacss/dev`, `@pandacss/preset-base`, `@pandacss/preset-panda`, `typescript`, `@types/react`, `@types/react-dom`, with the versions this workspace uses), `panda.config.ts` (`designSystem: '@kenmoini/ui'`), `postcss.config.cjs`, `next.config.ts` (`transpilePackages`), `tsconfig.json` (the options the guide will recommend: `strict`, `moduleResolution: bundler`, `jsx`, `resolveJsonModule`, `skipLibCheck`), a global stylesheet with the layer order, and one page that renders a Park component, a shared form field, a layout and a page family through the package's public entry. It has no lockfile and no `node_modules` in the repository.
- Pure helpers (how the fixture's manifest is rewritten; which CSS rules are looked for) are exported and tested.

- [ ] **Step 1: Write the failing tests** for the pure helpers (the rewritten manifest points at the tarball and keeps every other field; the CSS assertions fail on a stylesheet without the recipe rule and without the library's atomic class, and pass on one with both).
- [ ] **Step 2: Run** `node --test scripts/release/` — Expected: FAIL.
- [ ] **Step 3: Implement** the script and the fixture. Decide how the temporary app installs (it must not join this workspace: a folder outside the repository, its own `pnpm install` with the registry and the shared store) and keep the full run within a few minutes; report the timings.
- [ ] **Step 4: Run it for real** against a fresh pack. Then prove it catches what it is for: run it against tarballs you break on purpose in a scratch folder (one without `styled-system`, one without `dist/panda/buildinfo.json`, one whose manifest lacks a peer the fixture needs, one with a type error introduced into a copy of the source) and report how each fails. Nothing of this touches the repository's tree.
- [ ] **Step 5: Wire it.** `make release-check` runs the full check; CI gets a `consumer` job after `check` (needs network; cache as the other jobs do). `docs/development.md` describes both levels and what the full one needs.
- [ ] **Step 6: Run** the check chain (the fixture must not be picked up by the workspace's lint, typecheck, test or format in a way that fails or silently changes their scope: say how it is kept out or included).
- [ ] **Step 7: Commit** — `git commit -m "feat(release): a consumer check that installs the packed library into a fresh app"`.

### Task 4: The release workflow and the two guides

**Files:**

- Create: `.github/workflows/release.yml`, `docs/releasing.md`
- Modify: `docs/consuming.md` (rewritten for an app outside the workspace), `README.md`, `docs/known-issues.md`, `docs/development.md`, `packages/ui/README.md` if the guides' final wording changes what it points at

**Interfaces:**

- Consumes `check.mjs` (`tag`, `dist-tag`, `integrity`, `state`, `tarball`) and `consumer-check.mjs`.
- `release.yml`: triggers `push` of tags `v[0-9]+.[0-9]+.[0-9]+*` and `workflow_dispatch` (a dry run, always); default `permissions: contents: read`; `concurrency` per ref without cancelling a run in progress. Jobs:
  - `verify`: checkout, pnpm, Node from `.nvmrc`, install; on a tag, `check.mjs tag "$GITHUB_REF_NAME"`; then lib, lint, format check, typecheck, test.
  - `pack` (needs `verify`): `pnpm pack` for `packages/ui` once; `check.mjs tarball`; `consumer-check.mjs <tarball>`; upload the tarball as an artifact with its integrity string in the job summary.
  - `publish-github` (needs `pack`; `packages: write`): download the artifact; ask `https://npm.pkg.github.com` for this version; `check.mjs state`; publish the file with the dist-tag from `check.mjs dist-tag` when the state is `absent`, do nothing on `same`, fail on `different`. On a dry run, `--dry-run`.
  - `stage-npm` (needs `pack`; `id-token: write`): the same against `https://registry.npmjs.org`, with `npm stage publish <tarball> --access public --tag <dist-tag>`; a first step fails with a clear message unless `npm --version` is at least 11.15.0; `NODE_AUTH_TOKEN` is `secrets.NPM_TOKEN` (empty when the secret does not exist, in which case npm uses OIDC). On a dry run, `--dry-run`.
  - `release` (needs both; `contents: write`; tags only): `gh release create "$GITHUB_REF_NAME" <tarball> --generate-notes` with a first line saying the npm version waits for approval; `--prerelease` when the dist-tag is `next`.
- No step prints a token, writes one into a file that is uploaded, or enables shell tracing. A publish step can only run when the ref is a tag and the event is a push; a manual run can only reach `--dry-run`.

- [ ] **Step 1: Check the tools' real behaviour** and put the evidence in the report: `npm stage publish --help` and `npm help stage` (what a tarball argument, `--tag`, `--access`, `--provenance` and `--dry-run` do); how `npm view <name>@<version> dist.integrity --registry <url> --json` answers for an absent version and an absent package (exit code and output), against a harmless public package and a name that does not exist; whether "Re-run failed jobs" keeps the first attempt's artifacts (GitHub's documentation); what `actions/setup-node`'s `registry-url` writes and where. Run `npm stage publish <the packed tarball> --dry-run` and `npm publish <tarball> --dry-run --registry https://npm.pkg.github.com` locally and report what each does without credentials. Publish nothing.
- [ ] **Step 2: Write `release.yml`.** Lint it with `actionlint` if it is installed on the machine (do not install it); otherwise walk every `if:` and every `needs:` by hand in the report: for each of the four events (a tag push, a manual run, a branch push, a pull request) say which jobs run and which steps can reach a registry.
- [ ] **Step 3: `docs/releasing.md`**, from the workflow and the tools' documentation: one-time setup on each registry; cutting a release; approving the staged version on npm; moving from the `NPM_TOKEN` secret to a trusted publisher (created just before a release, staging-only); the dry run; pre-releases; retrying with "Re-run failed jobs"; what the workflow never does; what could not be rehearsed (the first release).
- [ ] **Step 4: `docs/consuming.md`**, rewritten for an app outside this workspace and checked step by step against Task 3's fixture (the guide and the fixture must agree file for file): installing from npm; installing from GitHub Packages (`.npmrc`, a token with `read:packages`, never committed); Panda; PostCSS and the layer order; transpiling in Next.js and a note for other bundlers; the TypeScript options; fonts; the `jsxMatchTag` and tracking notes it already has; the workspace case as a short section.
- [ ] **Step 5: `README.md`** (the package name; both guides; roadmap item 10 replaced by the three pieces, the first done), `docs/known-issues.md` (T1, F4 and S10 reworded to "before 1.0"; a `## Publishing (2026-12-11)` section with what this work leaves: the first release unrehearsed, the source entry and what it asks of a consumer's TypeScript settings, other bundlers unchecked, the export surface unreviewed), `docs/development.md` (the release workflow in the CI section).
- [ ] **Step 6: Run** the check chain; `make release-check` once more on the final tree.
- [ ] **Step 7: Commit** — `git commit -m "feat(release): a tag sends one tarball to GitHub Packages and stages it on npm; the releasing and consuming guides"`.
