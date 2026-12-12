# Publishing the design system: rename and release pipeline

Date: 2026-12-11. Status: the direction and the order were agreed with the owner in conversation; this
document was not reviewed by the owner before the build ("let's roll it"). Everything under "Our calls" was
decided by the author of this document.

Builds on: `docs/consuming.md` (how a workspace app consumes the library today), `docs/development.md`,
`.github/workflows/ci.yml`, `docs/known-issues.md` (rows L10, T1, F4 and S10 are in this work's path) and
the README's roadmap item 10 ("Publishing `@kemo/ui`, once the package prefix is decided").

## Intent

The owner needs the design system in another project. The library has never left this workspace: its
version is `0.0.0`, nothing builds its generated files before a pack, its tarball would carry 182 test
files, and no workflow publishes it. This work makes a tagged commit publish one tarball to GitHub Packages
and to npm, under a name both registries accept.

It is the first of three pieces agreed on 2026-12-11, each with its own design when its turn comes:

| Piece                                 | What it ships                                                                                          |
| ------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| 1. Rename and release pipeline (this) | `@kenmoini/ui` as it is consumed today: TypeScript source, Panda's generated modules, preset, manifest |
| 2. Compiled build                     | Prebuilt JavaScript with type declarations and a prebuilt stylesheet, for any bundler, Panda or not    |
| 3. Static distribution                | The stylesheet in parts, usable from a CDN, with a class reference and copyable HTML per component     |

## Goals, non-goals, anti-goals

**Goals**

- The package is `@kenmoini/ui` everywhere it is named in code, configuration, scripts, CI and current docs.
- `pnpm pack` in `packages/ui` produces a tarball that a project outside this workspace can install and use
  with Panda, and a check proves that on every CI run and before every publish.
- Pushing a tag `vX.Y.Z` whose version matches the package sends that one tarball to both registries: it
  is published on GitHub Packages and staged on npm, where the owner approves it with two-factor
  authentication before it goes live; a GitHub release is made. A failed half can be retried without a new
  version.
- Nothing is published by a pull request, a branch push or a workflow run without a tag (a manual run is a
  dry run).
- The owner can read, in one guide, what to set up once on each registry and how to cut a release; a
  consumer can read, in one guide, how to install from either registry and wire the library into an app.

**Non-goals**

- A compiled JavaScript build, type declaration files, a prebuilt stylesheet, or any consumer that does not
  use Panda (pieces 2 and 3).
- Splitting the package, optional dependencies, or subpath entries for the page families.
- The export surface review (known issues T1, F4, S10). The surface ships as it is at `0.1.0`; before `1.0`
  it can still change in a minor version.
- Changelog automation, release-please, changesets, or version bumps by a bot.
- Renaming the repository, the preview app (`@kemo/preview`, private), the "Kemo" brand in the mock copy,
  or anything under `docs/superpowers/` (history).

**Anti-goals** (the work has failed if any of these is true, even with every test green)

- A release publishes a tarball that was not the one the checks ran against.
- A workflow can publish without a tag, or publishes a version that differs from the tag.
- The published package cannot be installed and used by the documented steps.
- A secret, a token or the owner's email address is written into the repository.

## Constraints

- GitHub Packages' npm registry (`https://npm.pkg.github.com`) accepts only scoped packages whose scope is
  the owning account, in lower case, and links a package to its repository through the `repository` field.
  A new package there is private until its visibility is changed, and installing any package from it needs
  a token, public or not.
- npm as of December 2026 (checked against npmjs.com's docs, GitHub's changelog and `npm help stage` in npm
  11.19): a trusted publisher (OIDC, `id-token: write`, a GitHub-hosted runner, a `repository.url` that
  matches the repository exactly) can only **stage** a release unless direct publishing is switched on for
  that configuration, and npm recommends leaving it off. `npm stage publish <tarball>` needs npm 11.15.0 or
  later, takes any token type, and puts the version in a queue that is not installable until a maintainer
  approves it with two-factor authentication (`npm stage approve`, or on npmjs.com). A staged version
  holds its version number: the same version cannot be staged or published again. A trusted publisher is
  configured in an existing package's settings and expires unless a publish succeeds through it within two
  days. A package that does not exist yet can be created by staging with a granular token (a stage-only
  token is enough); npm then shows a public placeholder version `0.0.0-stage` until the first approval.
  Provenance is attached automatically for a public package from a public repository.
- The library's main entry is TypeScript source and its components take their class names from the
  package's own generated `styled-system/`, which is not committed (`.gitignore`). A tarball must carry
  `src`, `styled-system` and `dist/panda`, freshly generated.
- No new npm dependencies in the library or the preview. Workflow actions are pinned by commit SHA, as
  `ci.yml` pins them; no new third-party action where a CLI already on the runner does the job.
- The owner's dev server on port 3000 is never stopped by this work. **The rename will break it** (the
  package it serves changes name under it): the owner restarts `make dev` after the rename lands.
- Nothing is pushed and nothing is published by the build. The owner pushes and tags.
- One commit per task on `main`; e2e, gallery and `make pages-e2e` never run at the same time.

## Approaches

1. **Publish what the preview already consumes (chosen).** The tarball is the source, the generated Panda
   modules and the manifest. The first consumer uses Panda, so this works for it today, and the rename and
   the pipeline are needed by every later piece. Cost: a consumer's bundler must transpile the package and
   its TypeScript settings must suit the source; both are documented and checked.
2. **Compile first, then publish.** A real build for every bundler before the first release. It is piece 2:
   larger, with decisions of its own (bundler, client directives, stylesheet), and it would delay the
   project that is waiting.
3. **Keep the name and alias it.** Publish as `@kenmoini/kemo-ui` and have consumers alias it back to
   `@kemo/ui`. Rejected by the owner in favour of the rename.

For the registries: one tarball, built and checked once, published twice (chosen), instead of two packs,
so both registries hold identical bytes.

## The design

### The rename

Every occurrence of `@kemo/ui` becomes `@kenmoini/ui`: the package's `name`, the preview's dependency and
its imports, both Panda configs' `designSystem`, the Next config's `transpilePackages`, the Makefile, the
Containerfile, the CI workflow's `--filter` arguments, ESLint and test configuration, and every current doc
(`README.md`, `docs/*.md`, `docs/gallery/README.md` if it names it). `pnpm-lock.yaml` is regenerated by
`pnpm install`. Panda writes the name into `dist/panda/lib.json` and its import map from the package
manifest, so those follow. Files under `docs/superpowers/` are not touched.

Three places show the name as text on a page and change with it: the Clipboard example on the reference
pages (`npm install @kenmoini/ui`, asserted by `apps/preview/e2e/components.spec.ts`) and two lines of the
forum's mock copy. The e2e assertion follows, and the gallery shots that show those lines are captured
again; every other shot must match a same-day baseline of the commit before the rename.

### The package manifest

`packages/ui/package.json` gains or changes:

- `version`: `0.1.0`.
- `description`, `license` (`MIT`, as the root `LICENSE`), `keywords`, `homepage` (the preview on GitHub
  Pages), `bugs`, and `repository`: `{ "type": "git", "url": "git+https://github.com/kenmoini/kemo-design-system.git", "directory": "packages/ui" }`.
- `publishConfig`: `{ "access": "public" }`. No `registry` there: each publish names its registry.
- `files`: `dist`, `styled-system`, and `src` without tests and test fixtures (`*.test.ts`, `*.test.tsx`,
  `test-content.tsx`, test set-up files, and the public-surface guard tests).
- `scripts.prepack`: `panda codegen && panda lib`, so a pack can never carry stale generated files.
- `peerDependencies`: `react` and `react-dom` `>=19` (what is installed and tested; closes L10 by saying so),
  `@pandacss/dev` `^2.5.0` (the version the manifest is built with), and `@pandacss/preset-base` and
  `@pandacss/preset-panda` `^2.5.0`: the shipped preset names both, and Panda resolves them from the
  consumer's folder, so a consumer must install them.
- Panda's `exclude` in `packages/ui/panda.config.ts` gains the test fixtures (`test-content.tsx` and the
  like), so the manifest's build info no longer carries styles that only tests use.
- A `README.md` beside it, shown on both registries: what the package is, the install line, a pointer to
  the consuming guide, and that the entry is TypeScript source for now.

### The consumer check

`scripts/release/consumer-check.mjs`, with tests beside it in the house style (`node --test`):

1. Packs `packages/ui` into a temporary folder and reads the tarball's file list. It fails if the tarball
   holds a test file or fixture, lacks `styled-system/css/index.js`, `dist/panda/lib.json`,
   `dist/panda/preset.mjs`, `dist/panda/buildinfo.json`, `src/index.ts`, `README.md` or `LICENSE`, if the
   manifest inside names anything but `@kenmoini/ui`, or if `lib.json` names another package.
2. Creates a throwaway app in a temporary folder outside the workspace, the way the consuming guide tells a
   reader to: the tarball as a dependency, React, Panda and its two presets, TypeScript, a `panda.config.ts` with
   `designSystem: '@kenmoini/ui'`, and one module that renders a Park component, a shared form field, a
   layout and a page family.
3. In that app: installs, runs `panda codegen` and `panda cssgen`, and fails unless the stylesheet holds
   rules for a recipe the module uses and for an atomic class the library's own source uses; runs `tsc`
   with the compiler options the guide recommends; and builds the module with a real bundler (a minimal
   Next.js app with `transpilePackages`), failing on any error.

Two levels: `--quick` does step 1 only (seconds; no network). The full check does all three (it installs
from the registry, so it needs the network). `make release-check` runs the full check locally. CI runs the
quick level in the `check` job and the full level in a job of its own.

### The release workflow

`.github/workflows/release.yml`:

- **Triggers:** a push of a tag matching `v[0-9]+.[0-9]+.[0-9]+*`, and `workflow_dispatch` (always a dry
  run: it never publishes).
- **verify:** the tag without its `v` equals `packages/ui/package.json`'s version (a manual run skips this);
  then the check chain CI runs (lib, lint, format, typecheck, test).
- **pack:** `pnpm pack` once; the tarball is an artifact that every later job downloads. The full consumer
  check runs against that tarball.
- **publish-github:** downloads the artifact and publishes that file to `https://npm.pkg.github.com`
  (`packages: write`, the workflow's `GITHUB_TOKEN`).
- **stage-npm:** downloads the artifact and stages that file on `https://registry.npmjs.org` with
  `npm stage publish` (`id-token: write` for trusted publishing; when the repository has an `NPM_TOKEN`
  secret it is passed as the fallback credential, which the first release needs because a trusted
  publisher cannot exist before the package does). The job fails early, with a message that says how to
  fix it, if the runner's npm is older than 11.15.0. It does not approve anything: the owner does, with
  two-factor authentication, and only then is the version installable from npm.
- Both jobs first ask their registry for this version. If it is live with the same integrity hash as the
  artifact, the job succeeds without sending anything; if it is live with a different hash, the job fails
  and says so (the tarball was rebuilt: use "Re-run failed jobs", which keeps the first attempt's artifact,
  never "Re-run all jobs"). A version with a pre-release part (`0.2.0-beta.1`) goes out under the dist-tag
  `next`, otherwise `latest`.
- **release:** after both jobs, `gh release create` for the tag with generated notes and the tarball
  attached (`contents: write`); the notes say that the npm version waits for approval. Skipped on a dry
  run.
- Every job's permissions are the least it needs; the workflow's default is `contents: read`. Actions are
  pinned to the SHAs `ci.yml` uses. Concurrency: one run per tag.

### Docs

- `docs/releasing.md` (new): the one-time setup (npm: owning the `@kenmoini` scope, two-factor
  authentication, a granular stage-only token stored as the `NPM_TOKEN` secret for the first release;
  GitHub Packages: nothing to configure, the package appears private and its visibility is changed in its
  settings); how to cut a release (bump the version, commit, tag, push the tag, then approve the staged
  version on npm); moving from the token to a trusted publisher for `release.yml` (created just before a
  release, because it expires unless used within two days, and left staging-only); the dry run;
  pre-releases; retrying a half-failed release; what the workflow will never do; and that the very first
  release is the one path this build could not rehearse.
- `docs/consuming.md`: rewritten for an app outside this workspace: installing from npm (no token) or from
  GitHub Packages (an `.npmrc` with the scope's registry and a token with `read:packages`); the Panda,
  PostCSS, transpile and font steps it already has; the TypeScript options the source needs
  (`moduleResolution: bundler`, `jsx: react-jsx`, `resolveJsonModule`, and that a consumer's stricter options apply to the
  library's source); a note for bundlers other than Next.js; the workspace case kept as a short section.
- `README.md`: the package name, the consuming and releasing guides, and roadmap item 10 replaced by the
  three pieces with the first marked done. `docs/known-issues.md`: L10 closed; T1, F4 and S10 reworded to
  "before 1.0"; a new section for what this work leaves. `docs/development.md`: the new make target and the
  CI job.
- `packages/ui/CHANGELOG.md`: started by hand with `0.1.0`.

## Tests

- **Script tests** (`node --test`, run by `pnpm test:scripts`): the tarball rules of step 1 against
  fixture file lists (a test file present, a required file missing, a wrong name), the tag and version
  comparison, the dist-tag choice (`latest` and `next`), and the "already there" decision from a
  registry answer (absent, live with the same hash, live with another hash).
- **The consumer check itself**, quick level in CI's `check` job, full level in its own CI job and in the
  release workflow.
- **The rename:** the whole check chain, `pnpm build`, the e2e suite and `make pages-e2e` pass unchanged; a
  search finds no `@kemo/ui` outside `docs/superpowers/` and the changelog's history note.
- **The workflow:** validated by a YAML and expression linter if one is already available on the machine
  (`actionlint`), otherwise by review; its decision logic lives in the tested script, not in shell inside
  the YAML.

## Decisions (owner)

1. **Rename to `@kenmoini/ui`** (2026-12-11), "so we can build releases for GitHub Packages and NPM".
2. **Three pieces in this order:** rename and release pipeline, compiled build, static distribution; the
   first release need not include the compiled build.
3. The first consumer uses Panda; later consumers on other frameworks and bundlers, and static or
   server-rendered HTML in the manner of PatternFly, are to be supported by the later pieces.

## Our calls

1. The first version is `0.1.0`; the version lives in `packages/ui/package.json` and a release is a tag
   `vX.Y.Z` that must equal it.
2. One tarball is published to both registries; neither registry is named in `publishConfig`.
3. The preview app keeps its private name `@kemo/preview`; only the published package is renamed.
4. React's peer range becomes `>=19`, what is tested, instead of the untested `>=18` (L10).
5. The export surface is not reviewed first (T1): under `0.x` it can still change, and the project that is
   waiting should not wait for it.
6. On npm the workflow stages and the owner approves. That is npm's default for a trusted publisher and
   its recommendation, and it means a compromised workflow cannot put a version live. The first release
   uses a stage-only `NPM_TOKEN`, because a trusted publisher cannot be configured before the package
   exists.
7. A manual run of the release workflow is always a dry run; only a tag publishes.
8. Each registry job compares hashes before sending: the same bytes already live is success, other bytes
   under the same version is a failure. A half-failed release is retried with "Re-run failed jobs".
9. The consumer check builds a minimal Next.js app, because the consuming guide's main path is Next.js; other
   bundlers get a note in the guide, not a check, until piece 2.
10. The changelog is written by hand; GitHub's generated notes go on the release.
11. Test files and fixtures leave the tarball through `files`, not through an ignore file.
12. Files under `docs/superpowers/` keep the old name: they are the record of how the system was built.
13. The two Panda presets become peer dependencies beside `@pandacss/dev`; they are already what the
    consuming guide tells a reader to install.
14. The forum's mock copy and the Clipboard example say `@kenmoini/ui`: they name the package, not the
    brand.
15. Whether `kenmoini` is the owner's account or organisation on npm was not confirmed before the build.
    GitHub Packages fixes the scope either way; if the scope is not the owner's on npm, the npm half waits
    for a decision and the rest stands.

## Left to the builder

- The exact `files` patterns, and how the quick check recognises a test file or fixture.
- How the throwaway app is laid out and which exports its module renders, within "a Park component, a
  shared form field, a layout and a page family".
- How the full consumer check installs (the registry and the store it uses), and its time budget in CI.
- The shell of each workflow step, the artifact's name, and how the npm version guard reports.
- The wording of the package README, the changelog entry and the two guides, written from the result.
