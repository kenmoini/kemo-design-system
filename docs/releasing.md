# Releasing @kenmoini/ui

A release is a tag. Pushing `vX.Y.Z` (or `vX.Y.Z-pre.N`) whose version is the one in
`packages/ui/package.json` runs `.github/workflows/release.yml`, which packs one tarball, checks it,
publishes it on GitHub Packages and stages it on npm. On npm the owner then approves the staged
version with two-factor authentication; until then it cannot be installed from npm. A GitHub release
with generated notes and the tarball attached is made for the tag. How an app installs the package is
in [Consuming @kenmoini/ui](consuming.md).

## The workflow

| Job              | Runs on                  | What it does                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| ---------------- | ------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `verify`         | tag push and manual run  | On a tag: fails unless the tagged commit is on `main`, and unless the tag is `v` and the package's version (`check.mjs tag`). Then the check chain CI runs: `lib`, `lint`, `format:check`, `typecheck`, `test`. Works out the dist-tag: `next` for a pre-release, `latest` otherwise                                                                                                                                                                                                                                                                             |
| `pack`           | after `verify`           | `pnpm pack` in `packages/ui` once; the tarball rules (`check.mjs tarball`); records the tarball's integrity (`sha512-…`) as a job output and in the run's summary; on a later attempt of the run, the repack guard (see Retrying); uploads the tarball as the artifact `tarball`; then the full consumer check (`consumer-check.mjs`) on a copy of it. No write permission, no OIDC and no registry token: the install and the check's app run third-party code. Its token can read the run's artifacts (`actions: read`), and only the guard's step is given it |
| `publish-github` | after `pack`             | Downloads the artifact and fails unless its integrity is the one `pack` recorded. Asks `https://npm.pkg.github.com` for this version (`npm view --json`, read by `check.mjs state`): absent is published with `npm publish` and the workflow's token (`packages: write`); live with the same integrity is success without sending anything; live with another integrity fails                                                                                                                                                                                    |
| `stage-npm`      | after `pack`             | Installs npm 11.19.1 and checks that it can stage (`check.mjs npm-stage`), then the same as `publish-github` against `https://registry.npmjs.org`, with `npm stage publish --access public --tag <dist-tag>`. Its credential is a trusted publisher (`id-token: write`) or, until one exists, the `NPM_TOKEN` secret                                                                                                                                                                                                                                             |
| `release`        | after both, on tags only | `gh release create` for the tag, with the tarball, generated notes and a first line saying that the npm version can be installed only once the owner has approved it; `--prerelease` for a pre-release. A release that already exists, published and with the tarball, is left as it is                                                                                                                                                                                                                                                                          |

Both registry jobs name the registry twice in every npm command that reads or sends the package
(`--registry` and `--@kenmoini:registry`): a `@kenmoini:registry` line in an `.npmrc` would otherwise
win over `--registry` (checked with npm 11.19.1's dry runs), and `actions/setup-node` writes such a
line for GitHub Packages. A registry answer must be the document of the tarball's own name and
version, and a live one with no `sha512` integrity fails the job with a message that says so: its
bytes cannot be compared. A run, re-run included, uses the workflow file of the commit it was
started for (a re-run keeps the run's commit and ref, GitHub's documentation), so a fix to
`release.yml` reaches only a later tag.

## One-time setup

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

## Cutting a release

1. On a branch, set the new version in `packages/ui/package.json` and add its entry to
   `packages/ui/CHANGELOG.md`; merge it to `main` and let CI pass. For 0.1.0 this is done: the
   package is at 0.1.0 and the changelog has its entry.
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
4. Before approving the staged version on npm, check that it holds the same bytes as what is
   already public: the tarball attached to the GitHub release and the one GitHub Packages holds. Do
   not compare it with a run's summary: a later attempt of a run shows its own pack. In an empty
   folder, logged in with `npm login`, with `gh` logged in, and with the GitHub Packages token of
   [Consuming](consuming.md) in your user `~/.npmrc`:

   ```sh
   npm stage list @kenmoini/ui      # the staged versions and their stage ids (no version in the spec)
   npm stage view <stage-id>
   npm stage download <stage-id>    # writes kenmoini-ui-0.1.0-<stage-id>.tgz
   gh release download v0.1.0 --repo kenmoini/kemo-design-system --pattern kenmoini-ui-0.1.0.tgz --dir release
   mkdir github-packages
   npm pack @kenmoini/ui@0.1.0 --registry https://npm.pkg.github.com --@kenmoini:registry=https://npm.pkg.github.com --pack-destination github-packages
   cmp kenmoini-ui-0.1.0-<stage-id>.tgz release/kenmoini-ui-0.1.0.tgz && echo "same as the release"
   cmp kenmoini-ui-0.1.0-<stage-id>.tgz github-packages/kenmoini-ui-0.1.0.tgz && echo "same as GitHub Packages"
   npm stage approve <stage-id>     # only after both lines said same; asks for two-factor authentication
   ```

   `npm stage download` writes the staged tarball as the registry holds it, and `npm pack` of a
   registry version writes that version's tarball as downloaded (both read in npm 11.19.1's
   source); `cmp` prints nothing and exits 0 for identical files. If either differs, do not
   approve: see Retrying. The Staged Packages tab on npmjs.com approves too. Approving is the step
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
consumer check; each registry job downloads the artifact, compares its integrity, asks its registry
for the version and, if it is absent, runs `npm publish --dry-run` or `npm stage publish --dry-run`
with no token and without the job's OIDC variables (npm would otherwise exchange the job's OIDC token
even on a dry run); `release` is skipped. The publish steps are guarded by `if:` conditions that need
the push event and a `refs/tags/v` ref, so a manual run reaches only the `--dry-run` steps. npm's
dry-run output still prints `+ @kenmoini/ui@0.1.0 (staged)` and "has been staged"; the line before
it says `(dry-run)`, and nothing is sent. A dry run of a version a registry already has packs again
and compares: with byte-identical bytes the registry job reports the version already there and
rehearses nothing; with any change in the package since the release (a README edit included) the job
fails with "already on … with other bytes". To rehearse after a release, set the next version on a
branch and run the dry run there.

## Pre-releases

A version with a pre-release part (`0.2.0-beta.1`, tag `v0.2.0-beta.1`) goes out under the dist-tag
`next` on both registries, and its GitHub release is marked as a pre-release. An install without a
version or tag (`@kenmoini/ui`) keeps getting `latest`; `@kenmoini/ui@next` gets the pre-release. On
npm the dist-tag is fixed when the version is staged: to change it, reject the staged version and
stage it again (`npm help stage`).

## Retrying

Use "Re-run failed jobs" on the failed run.

- "Re-run failed jobs" runs the failed jobs again with the jobs that depend on them; the jobs that
  passed keep their outputs, and the run keeps the same commit and ref (GitHub's documentation), so
  the same workflow file. The first attempt's artifact stays with the run, so the registry jobs send
  the same tarball. GitHub's documentation does not say this; a GitHub staff answer in the community
  forum does (discussion 45415: "A full rerun will delete previous artifacts but a partial rerun
  will keep them around"). A run can be re-run up to 30 days after it started (GitHub's
  documentation), and its artifact is kept for the repository's retention period, 90 days by
  default.
- Each registry job asks its registry before sending. A registry that already has the version with
  the same bytes is success, so re-running a job that already sent its half is safe.
- Re-running `pack`, on its own or through "Re-run failed jobs" after it failed, is guarded. On a
  later attempt of the run, before it uploads anything, `pack` asks GitHub for the run's `tarball`
  artifact (`GET /repos/{owner}/{repo}/actions/runs/{run_id}/artifacts?name=tarball`, read by
  `check.mjs earlier-artifact`). None means no earlier attempt uploaded one, so no registry job of
  the run has sent anything (both download it), and the attempt goes on. One means the new pack must
  have its integrity (`check.mjs repack`): then the attempt goes on and replaces it with the same
  bytes; otherwise the job fails before uploading, naming both integrities, and nothing is sent. A
  lookup that fails, an expired artifact or several of that name fail the job too; they never count
  as none. The guard has never run on GitHub.
- Never "Re-run all jobs". It removes the run's earlier artifacts (GitHub Support, quoted in the
  community forum's discussion 17854; GitHub's documentation does not say), so the guard finds none
  and the new pack goes ahead even when an earlier attempt sent its tarball. Two packs of the same
  commit on the same machine gave identical bytes here, but nothing guarantees it on another runner
  image. If the bytes differ, a registry that already has the version answers with another integrity
  and its job fails, while the other registry can take the new bytes, leaving the two with different
  tarballs under one version. While npm's version is only staged, the check before approving
  (Cutting a release, step 4) catches that.
- Never delete a release tag and push it again to retry: the new run is a first attempt, with no
  earlier artifact to compare, and it packs again.
- When the guard refuses, find out whether anything was sent before overriding it. GitHub Packages
  (with the token of [Consuming](consuming.md) in your user `~/.npmrc`) and npm each answer E404
  for a version they do not have live, and npm's staging queue lists any staged version (a staged
  version may answer E404 to `npm view`, so all three are needed):

  ```sh
  npm view @kenmoini/ui@<version> --json --registry https://npm.pkg.github.com --@kenmoini:registry=https://npm.pkg.github.com
  npm view @kenmoini/ui@<version> --json --registry https://registry.npmjs.org --@kenmoini:registry=https://registry.npmjs.org
  npm stage list @kenmoini/ui      # or the Staged Packages tab on npmjs.com
  ```

  If all three show nothing for the version, nothing was sent: delete the run's `tarball` artifact
  (the run's summary page, Artifacts, the trash icon beside it; a deleted artifact cannot be
  restored) and re-run the failed jobs. The guard then finds none. If any registry has it, keep the
  artifact and see the next point.

- When something was sent and the registries now disagree, or the guard refused after a send:
  - A version staged on npm with other bytes than GitHub Packages' or the release's: reject it
    (`npm stage reject <stage-id>`, which asks for two-factor authentication and permanently deletes
    the staged tarball, `npm help stage`). npm documents rejecting and staging again for a staged
    version. To give npm GitHub Packages' bytes, download them (`npm pack` as in step 4) and stage
    that file by hand: `npm stage publish <file> --access public --tag <dist-tag>`, logged in with
    npm 11.15.0 or later; then check and approve as in step 4. When the run made no GitHub release
    (it needs both registry jobs to pass), compare with GitHub Packages only.
  - A version that is only staged on npm can always be rejected. When GitHub Packages does not have
    the version and npm has only staged it, rejecting it leaves neither registry with it, and the
    override above (delete the artifact, re-run the failed jobs) applies.
  - A version already live on a registry cannot be replaced: release the next version.
- A job that fails with "already on … with other bytes" found the version live with another
  integrity. Nothing was sent, and the version cannot be published again with these bytes: release
  the next version.
- npm may answer a version that is staged but not yet approved as absent (E404) to `npm view`; this
  could not be checked. A re-run of `stage-npm` after a successful stage then tries to stage again,
  and npm refuses, because a staged version holds its version number (`npm help stage`). That
  failure means the version is already waiting in npm's staging queue: check it as in step 4 and
  approve it (a re-run of the failed jobs then finds it live, and the job passes), or reject it and
  re-run the failed jobs to stage the run's tarball. The workflow never asks npm's staging queue
  itself: a trusted publisher's token cannot run `npm stage list`.
- `release` fails, without changing anything, when the tag's release exists as a draft or without
  the tarball: finish or delete that release on GitHub, then re-run the failed jobs.
- A half-done release that needs a change to `release.yml` cannot be finished by a re-run, which
  uses the tagged commit's file. The owner can stage the run's own tarball by hand: download the
  run's `tarball` artifact (the run's summary page, Artifacts), check that the tarball in it is the
  one GitHub Packages holds (`cmp` with GitHub Packages' copy, as in step 4), and stage it with
  `npm stage publish <file> --access public --tag <dist-tag>`; otherwise release the next version
  with the fixed workflow.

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
- GitHub Packages: whether its answer for a version carries `dist.integrity` (if it does not, the job
  fails and says so, and the version has to be compared by hand), what it answers with the
  workflow's token for a version or a package it does not have (without a token it answered E404
  for made-up names), and how it treats the `access: public` that npm sends from `publishConfig`.
- npm: staging a package that does not exist yet (npm's documentation and GitHub's changelog of 2
  October 2026 say a stage-only token can, and that a public placeholder version `0.0.0-stage`
  appears until the first approval); whether the token's package selection covers a package that
  does not exist; whether a staged version answers E404 to `npm view`, and the exact refusal when it
  is staged again; whether a successful stage counts as the first publish that keeps a new trusted
  publisher from expiring.
- The npm on the runner: `stage-npm` installs npm 11.19.1 because the Node 24 the runner has cached
  is not fixed, and Node 24 releases before 24.18.0 bundle an npm older than 11.15.0
  (nodejs.org/dist/index.json).
- `gh release create` with `--generate-notes` and `--notes` together, and `--verify-tag`.
- Whether a partial re-run keeps the first attempt's artifact, and whether a full re-run removes it
  (see Retrying): neither is in GitHub's documentation.
- The repack guard: run locally against a stand-in `gh` for a later attempt with no earlier
  artifact, an equal one, a different one, a failed lookup, an unreadable answer, a failed download
  and an archive without the tarball, but never on GitHub. GitHub's documentation lists the run
  artifacts endpoint and the archive download under the "Actions" read permission; that `gh api`
  follows the download's redirect was read in gh's source, not tried.
- Whether GitHub Packages ever answers for the `@kenmoini` scope with npmjs.com's document of a
  version while holding no copy of its own.
- The check before approving (Cutting a release, step 4): `npm stage download`, `npm pack` from
  GitHub Packages and `gh release download` were read in their tools' source or help, and none was
  run against the package.
- Whether rulesets are offered for this repository, and whether it is public (provenance).
