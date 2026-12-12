# Releasing @kenmoini/ui

A release is a tag. Pushing `vX.Y.Z` (or `vX.Y.Z-pre.N`) whose version is the one in
`packages/ui/package.json` runs `.github/workflows/release.yml`, which packs one tarball, checks it,
publishes it on GitHub Packages and stages it on npm. On npm the owner then approves the staged
version with two-factor authentication; until then it cannot be installed from npm. A GitHub release
with generated notes and the tarball attached is made for the tag. How an app installs the package is
in [Consuming @kenmoini/ui](consuming.md).

## The workflow

| Job              | Runs on                  | What it does                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| ---------------- | ------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `verify`         | tag push and manual run  | On a tag: fails unless the tagged commit is on `main`, and unless the tag is `v` and the package's version (`check.mjs tag`). Then the check chain CI runs: `lib`, `lint`, `format:check`, `typecheck`, `test`. Works out the dist-tag: `next` for a pre-release, `latest` otherwise                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `pack`           | after `verify`           | `pnpm pack` in `packages/ui` once; the tarball rules (`check.mjs tarball`); records the tarball's integrity (`sha512-…`) as a job output and in the run's summary; on a later attempt of the run, the repack guard (see Retrying); uploads the tarball as the artifact `tarball`; then the full consumer check (`consumer-check.mjs`) on a copy of it. No write permission, no OIDC and no registry token: the install and the check's app run third-party code. Its token can read the run's artifacts (`actions: read`), and only the guard's step has it in its environment. That is no wall: every step of the job runs on one virtual machine, as a user with passwordless `sudo` (GitHub's documentation), so code the install or the check runs could still reach the token the runner holds for the job |
| `publish-github` | after `pack`             | Installs npm 11.19.1, as `stage-npm` does, without a token. Downloads the artifact and fails unless its integrity is the one `pack` recorded. Asks `https://npm.pkg.github.com` for this version (`npm view --json`, read by `check.mjs state`): absent is published with `npm publish` and the workflow's token (`packages: write`); live with the same integrity is success without sending anything; live with another integrity fails                                                                                                                                                                                                                                                                                                                                                                       |
| `stage-npm`      | after `pack`             | Installs npm 11.19.1 and checks that it can stage (`check.mjs npm-stage`), then the same as `publish-github` against `https://registry.npmjs.org`, with `npm stage publish --access public --tag <dist-tag>`. Its credential is a trusted publisher (`id-token: write`) or, until one exists, the `NPM_TOKEN` secret                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `release`        | after both, on tags only | `gh release create` for the tag, with the tarball, generated notes and a first line saying that the npm version can be installed only once the owner has approved it; `--prerelease` for a pre-release. A release that already exists, published and with the tarball, is left as it is                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |

Both registry jobs name the registry twice in every npm command that reads or sends the package
(`--registry` and `--@kenmoini:registry`): a `@kenmoini:registry` line in an `.npmrc` would otherwise
win over `--registry` (checked with npm 11.19.1's dry runs), and `actions/setup-node` writes such a
line for GitHub Packages. A registry answer must be the document of the tarball's own name and
version, and a live one with no `sha512` integrity fails the job with a message that says so: its
bytes cannot be compared. A run, re-run included, uses the workflow file of the commit it was
started for (a re-run keeps the run's commit and ref, GitHub's documentation), so a fix to
`release.yml` reaches only a later tag.

## One-time setup

For the first release, follow The first release below for the order: it comes back here for each
part, and creates the npm token last, because the token should live only a few days.

### npm

1. The package is published under `@kenmoini`, the owner's user scope on npmjs.com (`kenmoini` is
   the owner's npm username). A scoped package is private by default on npm, which is why the
   manifest's `publishConfig.access` is `public` and the stage command passes `--access public`.
2. Two-factor authentication on the npm account. Staging needs it switched on, and approving a staged
   version asks for it (npm's staged publishing documentation).
3. A granular access token for the first release. A trusted publisher is configured in an existing
   package's settings, so the first release, which creates the package, needs a token. On npmjs.com,
   Access Tokens, Generate New Token: the permission "Read and write (stage only)" under Packages
   and scopes, which can stage but not publish; no "Bypass two-factor authentication"; an expiry a
   few days out. Under Select Packages, choose "Only select packages and scopes" and select the
   `@kenmoini` scope rather than a package: a package that does not exist yet cannot be selected,
   and the scope is the likelier choice to cover it. npm's documentation does not say whether
   either the scope or All Packages covers a package that does not exist yet (see What could not
   be rehearsed).
4. On GitHub, store the token as the repository secret `NPM_TOKEN`: Settings, Secrets and variables,
   Actions, New repository secret. Never put it in a file.

### GitHub

1. Workflow permissions: nothing to change. Each job of `release.yml` declares the permissions it
   needs (`contents: read` by default; `packages: write`, `id-token: write` or `contents: write` on
   the one job that needs each), and a workflow's `permissions` key applies whatever the default
   under Settings, Actions, General, Workflow permissions (GitHub's documentation). The restricted
   default (read access for `contents` and `packages`) is the right one to keep.
2. GitHub Packages: nothing to configure before the first release. The first publish creates the
   package, linked to this repository through the manifest's `repository` field, and private. Make it
   public once, after the first release: the package's settings, Danger Zone, Change visibility. A
   public package cannot be made private again. Even public, installing from GitHub Packages needs a
   token (see [Consuming](consuming.md)).
3. A tag ruleset, so only the owner can start a release: Settings, Rulesets, New ruleset, New tag
   ruleset; target the tags `v*`; enforcement Active; the rules Restrict creations, Restrict updates
   and Restrict deletions; repository admins on the bypass list. Only the bypass list can then create,
   move or delete a `v*` tag. Whether rulesets are offered for this repository depends on its plan,
   which this guide could not check. A ruleset does not stop someone with write access from running
   an edited copy of the workflow from a branch: the `if:` conditions that keep a manual run to
   `--dry-run` are in the workflow file itself. A GitHub environment with required reviewers on the
   two publishing jobs would close that; it can be added later, and an npm trusted publisher would
   then name it.

### Your machine

The check before approving a staged version (Every release, step 4) and the by-hand steps of
Retrying run on your own machine, in an empty folder. Set these up before the first tag:

1. npm 11.15.0 or later, which `npm stage publish` needs. The steps here were read in the source of
   npm 11.19.1, the npm the workflow installs: `npm install --global npm@11.19.1`, then
   `npm --version`.
2. npm logged in to your npm account, the one with two-factor authentication: `npm login`, then
   `npm whoami` prints your username.
3. The GitHub CLI logged in to your GitHub account: `gh auth login`, then `gh auth status`.
4. A personal access token (classic) with the `read:packages` scope, named in your user `~/.npmrc`
   as [Consuming](consuming.md) shows (`//npm.pkg.github.com/:_authToken=${GITHUB_PACKAGES_TOKEN}`,
   with `GITHUB_PACKAGES_TOKEN` set in your shell). npm sends it with every request to
   `npm.pkg.github.com`, which is how the steps read GitHub Packages' copy: GitHub Packages needs a
   token for any install, and the package stays private until you make it public after the first
   release.

## Cutting a release

### The first release

The release workflow has never run, and CI has not run on any commit of the work that built it
(none of them was on GitHub as this guide was written). Before the first tag, in this order:

1. Push `main`: `git push origin main`.
2. Wait for CI (Actions, CI) to pass on that push. Every job runs on the renamed package for the
   first time; the `consumer` job and the `check` job's last step (`check.mjs pack-check`) run for
   the first time at all; and `e2e` runs the forum's top-bar fix on Linux for the first time, where
   CI had seen the Discussions bar overflow a 375px page, with the forum's and the blog's new
   check that the bar stays inside its padding. A failure is fixed on `main` before going on.
3. Run the dry run on `main` (The dry run, below: Actions, Release, Run workflow, branch `main`).
   Expect `verify`, `pack`, `publish-github` and `stage-npm` to pass and `release` to be skipped,
   with these lines in the run's summary: `@kenmoini/ui@0.1.0 is not on https://npm.pkg.github.com yet.`
   and `Dry run: nothing was published.` from `publish-github`, and
   `@kenmoini/ui@0.1.0 is not live on https://registry.npmjs.org.` and
   `Dry run: nothing was staged (npm's own output says "staged" on a dry run too).` from
   `stage-npm`. Its step "Ask GitHub Packages for this version" is the first time GitHub Packages
   answers, with the workflow's token, for a package it does not have. If that step fails, stop:
   the workflow needs a change before any tag. On a tag the same failure would come while
   `stage-npm` stages the version in parallel, and a re-run could not fix it, since a re-run uses
   the tagged commit's workflow file.
4. Re-run that dry run's `pack` job once: on the run's page, in the Jobs list, the re-run icon
   beside `pack`, then Re-run jobs (`publish-github` and `stage-npm` run again with it; GitHub's
   documentation). This runs the repack guard (Retrying) on GitHub for the first time and shows
   whether a second pack on a runner has the same bytes. The guard's step, "An earlier attempt's
   tarball is the same", ends in one of three ways:
   - It passes and the summary says
     `Attempt 2 packed the same bytes as the earlier attempt's tarball (artifact <id>).`: the
     partial re-run kept the first attempt's artifact, and packs on the runner are identical. This
     is what Retrying expects.
   - It fails with `this attempt packed sha512-…, but an earlier attempt of this run uploaded sha512-…`:
     packs on the runner differ. A release can still go out, but on a release every re-run of
     `pack` that finds an earlier attempt's tarball will be refused, so a release that needs `pack`
     to run again after a send is finished by hand or replaced by the next version (Retrying).
   - It passes and the summary says
     `Attempt 2: no earlier tarball in the run; earlier sends: dry run: attempt 1's publish-github succeeded, attempt 1's stage-npm succeeded, and a dry run sends nothing.`:
     the partial re-run did not keep the first attempt's artifact, against the forum answer
     Retrying relies on. A release can still go out, but Retrying's re-runs cannot be counted on:
     finish a failed release by hand or release the next version.

   If the step fails in any other way (a lookup that fails, or an answer it cannot read), stop: the
   guard needs a change before any tag.

5. Set up what is left of One-time setup: your machine, and last the `NPM_TOKEN` secret (npm,
   steps 3 and 4), whose token expires a few days out.
6. Tag the commit of `main` that passed and push the tag: step 2 below, and the steps after it.

### Every release

1. On a branch, set the new version in `packages/ui/package.json` and add its entry to
   `packages/ui/CHANGELOG.md`. The consumer check's app and the consuming guide follow the version:
   set the `@kenmoini/ui` range in `scripts/release/fixture/package.json` and in the `package.json`
   of [Consuming](consuming.md) to `^<major>.<minor>.0` of the new version (`^0.2.0` for 0.2.0),
   since under 0.x `^0.1.0` does not reach 0.2.0. `pnpm test` fails until all three agree: in
   `scripts/release/consumer-check.test.mjs`, "the fixture's @kenmoini/ui range is
   ^<major>.<minor>.0 of the library's version" for the fixture and "every file of the fixture is
   shown whole in docs/consuming.md" for the guide. Merge it to `main` and let CI pass. For 0.1.0
   this is done: the package is at 0.1.0, the changelog has its entry and both ranges are `^0.1.0`.
2. Push `main` first: `verify` checks the tagged commit against `origin/main` as the run's checkout
   fetched it, so a commit that is only on your machine fails, even when the tag push uploads it.
   Then tag that commit of `main` and push the tag:

   ```sh
   git tag v0.1.0 <commit on main>
   git push origin v0.1.0
   ```

   A tag on a commit that is not on `main`, or whose version is not the package's, fails `verify`
   before anything is packed. Delete it (`git push --delete origin v0.1.0`, `git tag -d v0.1.0`) and
   tag again.

3. Watch the run under Actions, Release. Its summary shows the tarball's name and integrity and what
   each registry job did.
4. Before approving the staged version on npm, check that it holds the same bytes as GitHub
   Packages' copy, and as the GitHub release's asset when the run made a release (`release`
   passed). Do not compare it with a run's summary: a later attempt of a run shows its own pack. In
   an empty folder, with your machine set up (One-time setup), for 0.1.0:

   ```sh
   npm stage list @kenmoini/ui      # the staged versions and their stage ids (no version in the spec)
   npm stage view <stage-id>
   npm stage download <stage-id>    # writes kenmoini-ui-0.1.0-<stage-id>.tgz
   mkdir github-packages
   npm pack @kenmoini/ui@0.1.0 --registry https://npm.pkg.github.com --@kenmoini:registry=https://npm.pkg.github.com --pack-destination github-packages
   cmp kenmoini-ui-0.1.0-<stage-id>.tgz github-packages/kenmoini-ui-0.1.0.tgz && echo "same as GitHub Packages"
   # Only when the run made a release:
   gh release download v0.1.0 --repo kenmoini/kemo-design-system --pattern kenmoini-ui-0.1.0.tgz --dir release
   cmp kenmoini-ui-0.1.0-<stage-id>.tgz release/kenmoini-ui-0.1.0.tgz && echo "same as the release"
   npm stage approve <stage-id>     # only after each cmp said same; asks for two-factor authentication
   ```

   `npm stage download` writes the staged tarball as the registry holds it, and `npm pack` of a
   registry version writes that version's tarball as downloaded (both read in npm 11.19.1's
   source); `cmp` prints nothing and exits 0 for identical files. The `npm stage` commands here
   always ask the default registry, so a `@kenmoini:registry` line in your `~/.npmrc` does not
   divert them (read in the same source); the default is npmjs.org unless your `~/.npmrc` sets a
   `registry=` line, in which case add `--registry https://registry.npmjs.org` to each. If a `cmp` reports a difference, do not approve:
   see Retrying. The Staged Packages tab on npmjs.com approves too. Approving is the step
   that makes the version installable from npm. A trusted publisher's short-lived token cannot run
   any `npm stage` subcommand, so the workflow can never approve.

5. After the first release only: make the GitHub package public (One-time setup, GitHub, step 2), and
   plan the move to a trusted publisher (below).

## From the NPM_TOKEN secret to a trusted publisher

Once the package exists on npm, a trusted publisher can replace the token: the workflow then gets a
short-lived credential through OIDC, and no long-lived token sits in the repository's secrets.

1. Just before a release, not earlier: a new trusted publisher must complete its first successful
   publish within two days, or it expires and has to be deleted and created again (npm's trusted
   publishing documentation).
2. On npmjs.com, the package's Settings, Trusted publishing, GitHub Actions: Organization or user
   `kenmoini`, repository `kemo-design-system`, workflow filename `release.yml`, no environment (the
   workflow uses none). npm requires the package's `repository.url` to match the repository
   exactly; `packages/ui/package.json` names this repository,
   `git+https://github.com/kenmoini/kemo-design-system.git`. npm's documentation gives no example of
   the accepted form, so that this form passes is shown only by the first trusted publish. Leave the
   publisher staging-only: `npm stage publish` is always allowed, and a configuration created after
   3 September 2026 allows only that unless `npm publish` is chosen as well. Do not choose it.
3. Delete the `NPM_TOKEN` secret and revoke the token on npmjs.com. While the secret exists, npm
   falls back to it whenever the OIDC exchange fails, so a broken trusted publisher would go
   unnoticed.
4. npm then recommends the package's Publishing access setting "Require two-factor authentication
   and disallow tokens".
5. Cut the release as above. With a trusted publisher, npm attaches a provenance statement
   automatically when the repository and the package are public; the first release, made with the
   token, carries none (the workflow does not pass `--provenance`).

## The dry run

Actions, Release, Run workflow, on any branch. A manual run is always a dry run: `verify` skips the
tag and `main` checks and takes the version from `packages/ui/package.json`; `pack` packs and runs the
consumer check; each registry job installs npm 11.19.1, downloads the artifact, compares its
integrity, asks its registry for the version and, if it is absent, runs `npm publish --dry-run` or
`npm stage publish --dry-run` with no token and without the job's OIDC variables (npm would
otherwise exchange the job's OIDC token even on a dry run); `release` is skipped. The publish steps
are guarded by `if:` conditions that need the push event and a `refs/tags/v` ref, so a manual run
reaches only the `--dry-run` steps. npm's dry-run output still prints
`+ @kenmoini/ui@0.1.0 (staged)` and "has been staged"; the line before it says `(dry-run)`, and
nothing is sent. A dry run of a version a registry already has packs again and compares: with
byte-identical bytes the registry job reports the version already there and rehearses nothing; with
any change in the package since the release (a README edit included) the job fails with "already
on … with other bytes". To rehearse after a release, set the next version on a branch and run the
dry run there.

## Pre-releases

A version with a pre-release part (`0.2.0-beta.1`, tag `v0.2.0-beta.1`) goes out under the dist-tag
`next` on both registries, and its GitHub release is marked as a pre-release. An install without a
version or tag (`@kenmoini/ui`) keeps getting `latest`; `@kenmoini/ui@next` gets the pre-release. On
npm the dist-tag is fixed when the version is staged: to change it, reject the staged version and
stage it again (`npm help stage`).

## Retrying

Use "Re-run failed jobs" on the failed run; never "Re-run all jobs".

- "Re-run failed jobs" runs the failed jobs again with the jobs that depend on them; the jobs that
  passed keep their outputs, and the run keeps the same commit and ref (GitHub's documentation), so
  the same workflow file. The first attempt's artifact stays with the run, so the registry jobs send
  the same tarball. GitHub's documentation does not say this; a GitHub staff answer in the community
  forum does (discussion 45415: "A full rerun will delete previous artifacts but a partial rerun
  will keep them around"), and the first release's step 4 shows it once. A run can be re-run up to
  30 days after it started (GitHub's documentation), and its artifact is kept for the repository's
  retention period, 90 days by default.
- Each registry job asks its registry before sending. A registry that already has the version with
  the same bytes is success, so re-running a job that already sent its half is safe.
- Every attempt after the first packs again, so `pack` runs a guard before it uploads anything. It
  asks GitHub for the run's `tarball` artifact
  (`GET /repos/{owner}/{repo}/actions/runs/{run_id}/artifacts?name=tarball`, read by
  `check.mjs earlier-artifact`), and then:
  1. **An earlier attempt's tarball is still there** (`pack` re-run on its own, or "Re-run failed
     jobs" after `pack` failed): the new pack must have its integrity (`check.mjs repack`). Equal, the
     attempt goes on and replaces the artifact with the same bytes; different, it is refused.
  2. **No earlier tarball, and no earlier attempt's sending job succeeded**: `pack` reads each
     earlier attempt's jobs (`GET /repos/{owner}/{repo}/actions/runs/{run_id}/attempts/{n}/jobs`,
     read by `check.mjs earlier-sends`). If neither `publish-github` nor `stage-npm` succeeded, or
     was left unfinished, in any of them, the attempt goes on as a first one.
  3. **No earlier tarball, and an earlier attempt's sending job succeeded** (or never completed): on
     a tag push the attempt is refused, since what that job sent cannot be compared with the new
     pack. A manual run is never refused for this: its earlier sends were dry runs.

  A sending job succeeds only when its registry has the version (it sent it, or found it already
  there). One that failed, was cancelled or timed out is not counted, yet it may have sent: the
  registry took the tarball, then the job failed or ran out of time. Case 2 then lets the attempt
  go on, and if its new pack differs, that registry's own check fails on the other bytes while the
  other registry can take the new ones. Only the check before approving (Every release, step 4)
  catches that split, before npm makes the version installable.

  A refusal fails `pack` before it uploads anything, so this attempt sends nothing, and its message
  names what it found. A lookup that fails, an answer that is not a whole list, an expired artifact or
  several of that name fail the job too; none of them reads as "nothing was sent". The guard has
  never run on GitHub; the first release's step 4 runs it once, on a dry run.

- "Re-run all jobs" removes the run's earlier artifacts (GitHub Support, quoted in the community
  forum's discussion 17854; GitHub's documentation does not say), so it always lands in case 2 or 3:
  after an earlier sending job's success it is refused, which leaves the run unable to go on, and
  otherwise it packs and sends anew (case 2).
- After a refusal, re-running cannot finish the run: the job that refused is `pack`, and "Re-run
  failed jobs" runs it into the same refusal. One exception: a case 1 refusal when no earlier
  attempt's sending job succeeded (an earlier `pack` failed after uploading, so the registry jobs
  never ran). Confirm with the commands below that neither registry has the version, live or
  staged, delete the run's `tarball` artifact (the run's summary page, Artifacts, the trash icon
  beside it; a deleted artifact cannot be restored) and re-run the failed jobs: the guard is then in
  case 2. Otherwise finish the release by hand, as follows, or release the next version.
- When no attempt of the run started `publish-github` or `stage-npm` (both show as skipped in every
  attempt; the Latest menu beside the run's name lists the attempts, GitHub's documentation),
  nothing was sent, and a failure that needs a commit can be fixed under the same version: the
  consumer check failing on Linux, an upstream release breaking the fixture's unlocked install, or
  the guard itself failing on a later attempt. First confirm with the three commands below that
  neither registry has the version and that npm's staging queue does not list it. Then fix it on
  `main` (push it and let CI pass), delete the tag on GitHub and on your machine
  (`git push --delete origin v<version>`, `git tag -d v<version>`), and tag the fixed commit of
  `main` and push the tag (Every release, step 2).
- Once `publish-github` or `stage-npm` has started in any attempt, never delete the release tag and
  push it again: the new run is a first attempt, which checks nothing against what an earlier run
  sent, and it packs again.
- To finish a release by hand, first see what each registry holds: in an empty folder, with your
  machine set up (One-time setup). GitHub Packages and npm each answer E404 for a version they do not
  have live, and npm's staging queue lists any staged version (a staged version may answer E404 to
  `npm view`, so all three are needed):

  ```sh
  npm view @kenmoini/ui@<version> --json --registry https://npm.pkg.github.com --@kenmoini:registry=https://npm.pkg.github.com
  npm view @kenmoini/ui@<version> --json --registry https://registry.npmjs.org --@kenmoini:registry=https://registry.npmjs.org
  npm stage list @kenmoini/ui      # or the Staged Packages tab on npmjs.com
  ```

  Every by-hand step sends a file downloaded from a registry or from the run, never a pack made from
  a checkout: a new pack may hold other bytes than those already sent. "Step 4" below is Every
  release, step 4. By what the registries hold:
  - GitHub Packages has it, and npm has nothing live or staged: download GitHub Packages' copy (step
    4's `mkdir github-packages` and `npm pack` lines, with your version) and stage that file, naming
    npm's registry for the scope as the workflow does. Without `--@kenmoini:registry`, a
    `@kenmoini:registry` line in your `~/.npmrc` would send it to GitHub Packages instead (read in
    npm 11.19.1's source, and shown with an offline dry run):

    ```sh
    npm stage publish ./github-packages/kenmoini-ui-<version>.tgz --registry https://registry.npmjs.org --@kenmoini:registry=https://registry.npmjs.org --access public --tag <dist-tag>
    ```

    `<dist-tag>` is `latest`, or `next` for a pre-release. Staging asks for no two-factor
    authentication (`npm help stage`). Then check the staged version as in step 4 (its
    `npm stage list`, `npm stage download` and first `cmp` lines: GitHub Packages' copy is already
    in this folder), approve it, and create the GitHub release (the last case below): the run made
    none, since `release` waits for `stage-npm`.

    The `./` matters: npm reads `github-packages/<file>` without it as the GitHub repository of
    that name, not as a file (checked with npm 11.19.1's own argument parser), and would try to
    fetch and build it.

    If npm refuses this stage too because the package does not exist on npm yet (see What could not
    be rehearsed), the package has to be created by one ordinary publish of the same file, which
    goes live at once with no staging step and no approval; every later version stages. The
    file is GitHub Packages' copy: `node scripts/release/check.mjs integrity <file>`, run from a
    checkout, prints its integrity, which should be the one in the run's summary. Then:

    ```sh
    npm publish ./github-packages/kenmoini-ui-<version>.tgz --registry https://registry.npmjs.org --@kenmoini:registry=https://registry.npmjs.org --access public --tag <dist-tag>
    ```

    npm asks for two-factor authentication when the account requires it for publishing. Then use
    "Re-run failed jobs": `stage-npm` finds the version live with the same bytes and passes, and
    `release` creates the GitHub release. This fallback was never run.

  - npm has staged it with other bytes than GitHub Packages': reject it with
    `npm stage reject <stage-id>`, which asks for two-factor authentication and permanently deletes
    the staged tarball (`npm help stage`; npm documents rejecting and staging again), then stage
    GitHub Packages' copy as in the case above.
  - npm has staged it and GitHub Packages has nothing: reject the staged version so it never goes
    live alone, and release the next version.
  - A version already live on a registry with other bytes than the other's cannot be replaced:
    release the next version.
  - Both hold the same bytes. For a staged version, step 4's `cmp` against GitHub Packages' copy
    says so; then approve it (step 4's last line). For a version already live on npm, download
    GitHub Packages' copy as in step 4 and compare npm's copy with it:

    ```sh
    mkdir npmjs
    npm pack @kenmoini/ui@<version> --registry https://registry.npmjs.org --@kenmoini:registry=https://registry.npmjs.org --pack-destination npmjs
    cmp npmjs/kenmoini-ui-<version>.tgz github-packages/kenmoini-ui-<version>.tgz && echo "same on both"
    ```

    If the run made no GitHub release, create it from GitHub Packages' copy, with `--prerelease`
    added for a pre-release, as the workflow does:

    ```sh
    gh release create v<version> github-packages/kenmoini-ui-<version>.tgz --repo kenmoini/kemo-design-system --verify-tag --generate-notes
    ```

- A job that fails with "already on … with other bytes" found the version live with another
  integrity. Nothing was sent, and the version cannot be published again with these bytes: release
  the next version.
- npm may answer a version that is staged but not yet approved as absent (E404) to `npm view`; this
  could not be checked. A re-run of `stage-npm` after a successful stage then tries to stage again,
  and npm refuses, because a staged version holds its version number (`npm help stage`). That
  failure means the version is already waiting in npm's staging queue. The run has made no GitHub
  release (`release` waits for `stage-npm`), so check the staged version as in Every release, step
  4, against GitHub Packages' copy alone, and approve it; if GitHub Packages has nothing, see the
  cases above. Then re-run the failed jobs: `stage-npm` finds the version live with the same bytes and passes,
  and `release` makes the GitHub release. The workflow never asks npm's staging queue itself: a
  trusted publisher's token cannot run `npm stage list`.
- `release` fails, without changing anything, when the tag's release exists as a draft or without
  the tarball: finish or delete that release on GitHub, then re-run the failed jobs.
- A half-done release that needs a change to `release.yml` cannot be finished by a re-run, which
  uses the tagged commit's file: finish it by hand as above, or release the next version with the
  fixed workflow.

## What the workflow never does

- Publish from a pull request or a branch push (neither starts it), or from a manual run (only
  `--dry-run` steps are reachable).
- Approve the staged npm version, or publish to npm directly.
- Send a tarball other than the one `pack` checked: each job compares the downloaded file's integrity
  with the one `pack` recorded before it ran the consumer check.
- Replace or republish a version a registry already has, or change a GitHub release that exists.
- Give a registry token, write permission or OIDC to the jobs that run third-party code (`verify`
  and `pack`, whose installs and builds do), print a token, write one into a file it uploads, or
  enable shell tracing.
- Restore a cache, retry a publish in a loop, create a tag, bump a version, write the changelog or
  change a package's visibility.

## What could not be rehearsed

The very first release is the one path this build could not try: nothing was published, staged or
pushed, and no credential was used. Rehearsed: every script of the workflow, run locally by hand
against stand-in answers and stand-in `npm` and `gh` commands; `npm view --json` against
`registry.npmjs.org` and `npm.pkg.github.com` for made-up names; both send commands with `--dry-run`
and the `.npmrc` that `actions/setup-node` writes. Not verified, until the first release shows it:

- The workflow has never run on GitHub, and no workflow linter was available: its `if:` and `needs:`
  were walked by hand.
- The first release's checklist (Cutting a release) and Retrying's way out when no sending job
  started: the summary lines and messages they quote are the workflow's own, printed by its steps
  in local rehearsals, never on GitHub. The re-run icon beside a job and the Latest menu of a run's
  attempts are as GitHub's documentation describes them, and how a skipped job shows there was not
  seen. That CI saw the Discussions bar overflow a 375px page is from the forum fix's commit
  message.
- That code run by the install or the consumer check in `pack` could reach the job's token: GitHub's
  documentation says its Linux runners give passwordless `sudo`, and public reports of the
  tj-actions/changed-files compromise (March 2025) describe a step reading secrets from the runner
  process's memory with it. Not tried here.
- GitHub Packages: whether its answer for a version carries `dist.integrity` (if it does not, the job
  fails and says so, and the version has to be compared by hand), what it answers with the
  workflow's token for a version or a package it does not have (without a token it answered E404
  for made-up names; the first release's step 3, a dry run, asks it before any tag), and how it
  treats the `access: public` that npm sends from `publishConfig`.
- npm: staging a package that does not exist yet (npm's documentation and GitHub's changelog of 2
  October 2026 say a stage-only token can, and that a public placeholder version `0.0.0-stage`
  appears until the first approval); whether the token's package selection covers a package that
  does not exist; whether a staged version answers E404 to `npm view`, and the exact refusal when it
  is staged again; whether a successful stage counts as the first publish that keeps a new trusted
  publisher from expiring. The `npm help stage` of npm 11.19.1, cited in this guide, still lists
  "Package must exist: The package you're configuring must already exist on the npm registry"
  among its prerequisites; the current page for `npm stage` on docs.npmjs.com (npm 11.21.3) no
  longer does, and says "Staged publishing will allow you to create a new package if it does not
  exist." The workflow follows the newer page, and the first tag shows which is right; the older
  line is no reason to stop before it.
- The npm on the runner: both registry jobs install npm 11.19.1 because the Node 24 the runner has
  cached is not fixed, and Node 24 releases before 24.18.0 bundle an npm older than 11.15.0
  (nodejs.org/dist/index.json).
- `gh release create` with `--generate-notes` and `--notes` together, and `--verify-tag`.
- Whether a partial re-run keeps the first attempt's artifact, and whether a full re-run removes it
  (see Retrying): neither is in GitHub's documentation. The first release's step 4 shows the first.
- The repack guard: run locally against a stand-in `gh` (a later attempt with an equal, a different
  or no earlier tarball; no earlier send, an earlier `publish-github` or `stage-npm` success or
  unfinished job, a third attempt after a send and a failed pack, a manual run; a failed or
  unreadable lookup, a failed download, an archive without the tarball), but never on GitHub; the
  first release's step 4 runs it once, on a dry run. Its three endpoints (the run's
  artifacts, an artifact's archive, an attempt's jobs) are listed under the "Actions" read
  permission in GitHub's documentation and have never been called from this workflow. That
  `gh api` follows the archive's redirect was read in gh's source, not tried. That the jobs endpoint
  names a job by its `name:` (`publish-github`, `stage-npm`, pinned by a test) is how GitHub shows
  job names; its documentation does not say it.
- Whether GitHub Packages ever answers for the `@kenmoini` scope with npmjs.com's document of a
  version while holding no copy of its own.
- The check before approving (Every release, step 4) and the by-hand steps of Retrying:
  `npm stage download`, `npm pack` from a registry, `npm stage publish`, `gh release download` and
  `gh release create` were read in their tools' source or help, and none was run against the
  package. That the by-hand `npm stage publish` goes to npmjs.org with both registry flags, even
  with a `@kenmoini:registry` line for GitHub Packages in the user config, and to GitHub Packages
  without them, was shown with offline dry runs of a stand-in tarball.
- Whether rulesets are offered for this repository, and whether it is public (provenance).
