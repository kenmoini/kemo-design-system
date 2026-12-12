// The rules a release of @kenmoini/ui must obey, as pure functions: what a packed tarball may and must
// hold, which tag releases which version, which dist-tag a version goes out under, and whether a
// registry already has the bytes being sent. `check.mjs` is their command line; the release workflow
// and `make release-check-quick` call it.
import { createHash } from 'node:crypto'
import path from 'node:path'

export const PACKAGE_NAME = '@kenmoini/ui'

/** What every tarball must carry, as `tar -tzf` names it. */
export const REQUIRED_FILES = [
  'package/package.json',
  'package/README.md',
  'package/LICENSE',
  'package/src/index.ts',
  'package/styled-system/css/index.js',
  'package/dist/panda/lib.json',
  'package/dist/panda/preset.mjs',
  'package/dist/panda/buildinfo.json',
]

/**
 * The peers an app must install beside the package, so the packed manifest must declare them: the
 * source imports React and @pandacss/dev, and the shipped preset names the two Panda presets,
 * which Panda resolves from the app's folder. An app that installs them builds whether or not they
 * are declared (the consumer check's app does), so only this rule notices one going missing.
 */
export const REQUIRED_PEERS = [
  'react',
  'react-dom',
  '@pandacss/dev',
  '@pandacss/preset-base',
  '@pandacss/preset-panda',
]

// The guards that keep the export surface from shrinking (see their own comments).
const GUARD_TESTS = new Set([
  'package/src/public-exports.test.ts',
  'package/src/public-types.test.ts',
])
const DEPENDENCY_FIELDS = [
  'dependencies',
  'devDependencies',
  'peerDependencies',
  'optionalDependencies',
]
// Ranges that only this workspace can resolve: pnpm pack rewrites workspace: and catalog: ones, and a
// file: or link: path points at a folder no consumer has.
const LOCAL_RANGE = /^(?:workspace|catalog|file|link):/

/** Why a packed file is test-only, or null when it belongs in the package. */
function testKind(file) {
  // A folder's own entry (`tar -czf` writes them; `pnpm pack` does not) is not a file.
  if (file.endsWith('/')) return null
  if (GUARD_TESTS.has(file)) return 'a public-surface guard test'
  if (/\.test\.[cm]?[jt]sx?$/.test(file)) return 'a test file'
  if (file.startsWith('package/src/test/')) return 'a test set-up file'
  // `test-content.tsx`, `test-posts.tsx`, `test-data.ts`, `test-fixtures.ts`: the hyphen keeps
  // `testimonial.tsx` out.
  if (file.startsWith('package/src/') && /\/test-[^/]+\.[cm]?[jt]sx?$/.test(file)) {
    return 'a test fixture'
  }
  return null
}

/**
 * Every file `exports` points at, with where it is named (`exports["./css"]["types"]`). A target
 * with a `*` is a pattern and is skipped, and so is a null (blocked) subpath.
 * @returns {[string, string][]}
 */
function exportTargets(value, where = 'exports', out = []) {
  if (typeof value === 'string') {
    if (!value.includes('*')) out.push([value, where])
  } else if (Array.isArray(value)) {
    value.forEach((entry, at) => exportTargets(entry, `${where}[${at}]`, out))
  } else if (value && typeof value === 'object') {
    for (const [key, entry] of Object.entries(value)) {
      exportTargets(entry, `${where}[${JSON.stringify(key)}]`, out)
    }
  }
  return out
}

/**
 * The problems in a packed tarball, from its file list (as `tar -tzf` prints it, with the `package/`
 * prefix), its `package/package.json` and its `package/dist/panda/lib.json` (null when absent). An
 * empty array means the tarball is good.
 * @param {string[]} paths
 * @param {object | null} manifest
 * @param {object | null} libManifest
 * @returns {string[]}
 */
export function tarballProblems(paths, manifest, libManifest) {
  const problems = []
  for (const file of paths) {
    if (!file.startsWith('package/')) {
      problems.push(`an entry outside package/: ${file}`)
    } else if (file.split('/').includes('..')) {
      problems.push(`an entry with a .. segment: ${file}`)
    } else {
      const kind = testKind(file)
      if (kind) problems.push(`${kind}: ${file}`)
    }
  }
  const present = new Set(paths)
  const missing = new Set()
  for (const file of REQUIRED_FILES) {
    if (!present.has(file)) {
      problems.push(`missing: ${file}`)
      missing.add(file)
    }
  }
  // What the packed manifest's `exports` promises: a target the required list already reported
  // missing is not reported again.
  for (const [target, where] of exportTargets(manifest?.exports)) {
    const file = `package/${target.replace(/^\.\//, '')}`
    if (!present.has(file) && !missing.has(file)) {
      problems.push(`missing: ${file} (${where})`)
      missing.add(file)
    }
  }
  // The source files lib.json lists, relative to dist/ (the folder above it): Panda extracts them
  // again when it cannot use buildinfo.json, so one the tarball lacks is a style lost silently,
  // and a sign that the package's `files` and Panda's `include` and `exclude` disagree.
  const unshipped = (Array.isArray(libManifest?.files) ? libManifest.files : []).filter((entry) => {
    const file = path.posix.normalize(`package/dist/${entry}`)
    return !present.has(file) && !missing.has(file)
  })
  if (unshipped.length) {
    const shown = unshipped.slice(0, 5).join(', ')
    const more = unshipped.length > 5 ? ` and ${unshipped.length - 5} more` : ''
    problems.push(
      `dist/panda/lib.json lists ${unshipped.length} file${unshipped.length === 1 ? '' : 's'} the tarball lacks: ${shown}${more}`,
    )
  }

  if (manifest?.name !== PACKAGE_NAME) {
    problems.push(`package.json names ${JSON.stringify(manifest?.name)}, not "${PACKAGE_NAME}"`)
  }
  if (libManifest?.name !== PACKAGE_NAME) {
    problems.push(
      `dist/panda/lib.json names ${JSON.stringify(libManifest?.name)}, not "${PACKAGE_NAME}"`,
    )
  }
  if (manifest && !manifest.version) problems.push('package.json has no version')
  if (libManifest && !libManifest.version) problems.push('dist/panda/lib.json has no version')
  if (manifest?.version && libManifest?.version && manifest.version !== libManifest.version) {
    problems.push(
      `package.json is version ${manifest.version} but dist/panda/lib.json is ${libManifest.version}`,
    )
  }
  // pnpm pack strips the pre-publish scripts from the manifest it packs; one still there means the
  // tarball was made another way (npm pack, or pnpm's --skip-manifest-obfuscation).
  const prepack = manifest?.scripts?.prepack
  if (prepack !== undefined) {
    problems.push(
      `package.json keeps scripts.prepack (${JSON.stringify(prepack)}): pnpm pack strips it, so this tarball was packed another way`,
    )
  }
  if (manifest) {
    for (const peer of REQUIRED_PEERS) {
      if (!Object.hasOwn(manifest.peerDependencies ?? {}, peer)) {
        problems.push(`package.json does not declare the peer dependency ${peer}`)
      }
    }
  }
  for (const field of DEPENDENCY_FIELDS) {
    for (const [name, range] of Object.entries(manifest?.[field] ?? {})) {
      if (LOCAL_RANGE.test(String(range))) {
        problems.push(
          `package.json keeps a range only this workspace can resolve: ${field}[${JSON.stringify(name)}] is ${JSON.stringify(range)}`,
        )
      }
    }
  }
  return problems
}

// SemVer 2.0 without build metadata (npm drops it, so a tag carrying it would not name the version).
const NUMBER = '(?:0|[1-9]\\d*)'
const PRE_ID = '(?:0|[1-9]\\d*|\\d*[A-Za-z-][0-9A-Za-z-]*)'
const VERSION = new RegExp(`^${NUMBER}\\.${NUMBER}\\.${NUMBER}(?:-${PRE_ID}(?:\\.${PRE_ID})*)?$`)

/**
 * The version a release tag names: `v0.1.0` → `0.1.0`, `v0.2.0-beta.1` → `0.2.0-beta.1`, anything
 * else → null.
 * @param {string} tag
 * @returns {string | null}
 */
export function versionForTag(tag) {
  if (typeof tag !== 'string' || !tag.startsWith('v')) return null
  const version = tag.slice(1)
  return VERSION.test(version) ? version : null
}

/**
 * Whether a tag releases exactly this version.
 * @param {string} tag
 * @param {string} version
 */
export function tagMatchesVersion(tag, version) {
  const tagged = versionForTag(tag)
  return tagged !== null && tagged === version
}

/**
 * The dist-tag a version goes out under: `next` for a pre-release, otherwise `latest`.
 * @param {string} version
 * @returns {'latest' | 'next'}
 */
export function distTag(version) {
  if (typeof version !== 'string' || !VERSION.test(version)) {
    throw new Error(`${JSON.stringify(version)} is not a version (X.Y.Z or X.Y.Z-pre.N)`)
  }
  return version.includes('-') ? 'next' : 'latest'
}

/**
 * The integrity string npm records for a tarball (`dist.integrity`): `sha512-` and the base64
 * SHA-512 of its bytes.
 * @param {Uint8Array} bytes
 */
export function integrityOf(bytes) {
  return `sha512-${createHash('sha512').update(bytes).digest('base64')}`
}

/**
 * What a registry holds for this version, read from what `npm view <name>@<version> --json` prints
 * on stdout: the version's document (what the release workflow passes), its `dist` object
 * (`… dist --json`) or its integrity string (`… dist.integrity --json`). npm's E404 error is
 * absent: null (npm 11 answers E404 both for a version the package lacks and for a package that
 * does not exist). Everything else throws, an empty answer included: npm printed nothing because it
 * did not run, was stopped, or was asked for a field the version lacks. Absent is what lets a
 * publish go ahead, so it is never a guess. The document's `name` and `version` come back with its
 * integrity, for registryState to check; the other two forms carry neither.
 * @param {string} answer
 * @returns {{ integrity?: string, name?: string, version?: string } | null}
 */
export function parseRegistryAnswer(answer) {
  const text = String(answer ?? '').trim()
  if (text === '') {
    throw new Error(
      "the registry's answer is empty: npm printed nothing, so it did not run, was stopped, or was asked for a field the version lacks. Pass the whole version document (npm view <name>@<version> --json): npm answers E404 when the version or the package is absent",
    )
  }
  const shown = text.length > 200 ? `${text.slice(0, 200)}…` : text
  let value
  try {
    value = JSON.parse(text)
  } catch {
    throw new Error(`the registry's answer is not JSON: ${shown}`)
  }
  if (typeof value === 'string') return { integrity: value }
  if (value && typeof value === 'object' && !Array.isArray(value)) {
    if ('error' in value) {
      const { code, summary } = value.error ?? {}
      if (code === 'E404') return null
      throw new Error(
        `the registry answered ${code ? `${code}${summary ? `: ${summary}` : ''}` : 'an error'}`,
      )
    }
    if (value.dist && typeof value.dist === 'object') {
      return { integrity: value.dist.integrity, name: value.name, version: value.version }
    }
    if (typeof value.integrity === 'string' || typeof value.tarball === 'string') {
      return { integrity: value.integrity }
    }
  }
  throw new Error(
    `the registry's answer is not a version, its dist object, an integrity string or an npm error: ${shown}`,
  )
}

/**
 * Whether the registry has this version, and with these bytes: `absent` (send it), `same` (already
 * there: nothing to do) or `different` (other bytes under this version). A live answer must be the
 * document of the artifact's own name and version (`artifact`, read from the tarball); any other,
 * or one that names neither, throws. A live version whose answer carries no sha512 hash throws:
 * neither `same` nor `different` can be proved, and only a person comparing the live tarball with
 * the artifact can tell. An integrity string may list several hashes (`sha512-… sha1-…`); `same`
 * needs every sha512 one to be the artifact's, since `same` sends nothing and reports success.
 * @param {{ integrity?: string, name?: string, version?: string } | null} live
 * @param {string} artifactIntegrity
 * @param {{ name: string, version: string }} artifact
 * @returns {'absent' | 'same' | 'different'}
 */
export function registryState(live, artifactIntegrity, artifact) {
  if (typeof artifactIntegrity !== 'string' || artifactIntegrity === '') {
    throw new Error("the artifact's integrity is empty")
  }
  if (typeof artifact?.name !== 'string' || typeof artifact?.version !== 'string') {
    throw new Error("the artifact's name and version are required")
  }
  if (live == null) return 'absent'
  if (live.name !== artifact.name || live.version !== artifact.version) {
    throw new Error(
      `the registry's answer is for ${live.name ?? '(no name)'}@${live.version ?? '(no version)'}, but ${artifact.name}@${artifact.version} was asked for: nothing is sent. Pass the whole version document (npm view <name>@<version> --json)`,
    )
  }
  const hashes = (typeof live.integrity === 'string' ? live.integrity.split(/\s+/) : []).filter(
    (hash) => hash.startsWith('sha512-'),
  )
  if (!hashes.length) {
    throw new Error(
      `the registry has this version, but its answer carries no sha512 integrity (dist.integrity), so it cannot be proved to hold the artifact's bytes (${artifactIntegrity}): nothing is sent. Compare the live tarball with the artifact by hand`,
    )
  }
  return hashes.every((hash) => hash === artifactIntegrity) ? 'same' : 'different'
}

/** The name of the artifact the release workflow's pack job uploads its tarball as. */
export const RELEASE_ARTIFACT = 'tarball'

/**
 * The release tarball an earlier attempt of this workflow run uploaded, read from what
 * `GET /repos/{owner}/{repo}/actions/runs/{run_id}/artifacts?name=tarball` answers: `{ id }`, or
 * null when the run has none. Only a whole, well-formed list can say none: an empty answer, one that
 * is not an artifact list (an error document) or one that lists fewer artifacts than its
 * `total_count` throws, so a failed lookup never reads as none. An expired artifact, or several,
 * throws too: neither can be compared with a new pack.
 * @param {string} answer
 * @returns {{ id: number } | null}
 */
export function earlierArtifact(answer) {
  const text = String(answer ?? '').trim()
  if (text === '') throw new Error('the artifact list is empty: the lookup printed nothing')
  const shown = text.length > 200 ? `${text.slice(0, 200)}…` : text
  let value
  try {
    value = JSON.parse(text)
  } catch {
    throw new Error(`the artifact list is not JSON: ${shown}`)
  }
  if (
    !value ||
    typeof value !== 'object' ||
    !Array.isArray(value.artifacts) ||
    typeof value.total_count !== 'number'
  ) {
    throw new Error(`the answer is not an artifact list: ${shown}`)
  }
  if (value.artifacts.length < value.total_count) {
    throw new Error(
      `the answer lists ${value.artifacts.length} of ${value.total_count} artifacts, so it cannot say whether an earlier attempt uploaded a ${RELEASE_ARTIFACT}`,
    )
  }
  const found = value.artifacts.filter((artifact) => artifact?.name === RELEASE_ARTIFACT)
  if (found.length === 0) return null
  if (found.length > 1) {
    throw new Error(
      `the run has ${found.length} artifacts named ${RELEASE_ARTIFACT} (${found.map((artifact) => artifact.id).join(', ')}): which one an earlier attempt sent cannot be told`,
    )
  }
  const [artifact] = found
  if (!Number.isInteger(artifact.id)) {
    throw new Error(`the run's ${RELEASE_ARTIFACT} artifact has no numeric id: ${shown}`)
  }
  if (artifact.expired) {
    throw new Error(
      `the run's ${RELEASE_ARTIFACT} artifact ${artifact.id} has expired, so this attempt's tarball cannot be compared with it`,
    )
  }
  return { id: artifact.id }
}

/**
 * The release workflow's jobs that send the tarball to a registry, as the jobs API names them: the
 * `name:` release.yml gives each (a test pins the two together).
 */
export const SENDING_JOBS = ['publish-github', 'stage-npm']

/**
 * Whether a later attempt of a release run that finds no earlier tarball (an earlier attempt never
 * uploaded one, or "Re-run all jobs" removed it) may pack and send anew. `answers` are what
 * `GET /repos/{owner}/{repo}/actions/runs/{run_id}/attempts/{n}/jobs?per_page=100` returned for each
 * earlier attempt, attempt 1 first. A sending job that succeeded, or never completed, in any of them
 * is a send (its `outcome` says which): on a release (`release` true, a tag push) the attempt is
 * refused, since what was sent cannot be compared with a new pack. Success is the signal because a
 * sending job succeeds only when its registry has the version (it sent it, or found it already
 * there). A job that failed, was cancelled or timed out is not counted, yet it may have sent (the
 * registry took the tarball, then the job failed or ran out of time): the attempt then goes on, and
 * if its new pack differs, that registry's own check fails on the other bytes while the other
 * registry can take the new ones. Only the owner's comparison before approving the staged npm
 * version (Cutting a release in docs/releasing.md) catches that split before npm makes it
 * installable. A dry run (`release` false) sends nothing, so it is never refused. Only whole,
 * well-formed answers count: a failed lookup throws.
 * @param {string[]} answers
 * @param {boolean} release
 * @returns {{ sends: { attempt: number, job: string, outcome: string }[], refuse: boolean }}
 */
export function earlierSends(answers, release) {
  if (typeof release !== 'boolean') throw new Error('release must be true or false')
  if (!Array.isArray(answers) || answers.length === 0) {
    throw new Error("no earlier attempt's job list was given")
  }
  const sends = []
  answers.forEach((answer, index) => {
    const attempt = index + 1
    const text = String(answer ?? '').trim()
    if (text === '') {
      throw new Error(`attempt ${attempt}'s job list is empty: the lookup printed nothing`)
    }
    const shown = text.length > 200 ? `${text.slice(0, 200)}…` : text
    let value
    try {
      value = JSON.parse(text)
    } catch {
      throw new Error(`attempt ${attempt}'s job list is not JSON: ${shown}`)
    }
    if (
      !value ||
      typeof value !== 'object' ||
      !Array.isArray(value.jobs) ||
      typeof value.total_count !== 'number'
    ) {
      throw new Error(`attempt ${attempt}'s answer is not a job list: ${shown}`)
    }
    if (value.jobs.length < value.total_count) {
      throw new Error(
        `attempt ${attempt}'s answer lists ${value.jobs.length} of ${value.total_count} jobs, so it cannot say whether a sending job ran`,
      )
    }
    for (const job of value.jobs) {
      if (typeof job?.name !== 'string') {
        throw new Error(`attempt ${attempt} lists a job without a name: ${shown}`)
      }
      if (!SENDING_JOBS.includes(job.name)) continue
      if (job.status !== 'completed') {
        const outcome = `did not complete (status: ${job.status ?? 'none'})`
        sends.push({ attempt, job: job.name, outcome })
      } else if (job.conclusion === 'success') {
        sends.push({ attempt, job: job.name, outcome: 'succeeded' })
      }
    }
  })
  return { sends, refuse: release && sends.length > 0 }
}

/**
 * Whether a later attempt of a release run packed the same bytes as the tarball an earlier attempt
 * uploaded: `same`, or `different`, in which case the earlier bytes may already be on a registry
 * and this attempt must not send its own.
 * @param {string} earlierIntegrity
 * @param {string} packedIntegrity
 * @returns {'same' | 'different'}
 */
export function repackState(earlierIntegrity, packedIntegrity) {
  for (const [what, integrity] of [
    ["the earlier attempt's", earlierIntegrity],
    ["this attempt's", packedIntegrity],
  ]) {
    if (typeof integrity !== 'string' || integrity === '') {
      throw new Error(`${what} integrity is empty`)
    }
  }
  return earlierIntegrity === packedIntegrity ? 'same' : 'different'
}

/** The first npm with `npm stage publish`. */
export const NPM_STAGE_MINIMUM = '11.15.0'

/**
 * Whether an npm version (what `npm --version` prints) has `npm stage publish`: 11.15.0 or later,
 * in SemVer order (a pre-release of 11.15.0 comes before it).
 * @param {string} npmVersion
 */
export function npmCanStage(npmVersion) {
  if (typeof npmVersion !== 'string' || !VERSION.test(npmVersion)) {
    throw new Error(`${JSON.stringify(npmVersion)} is not a version (X.Y.Z or X.Y.Z-pre.N)`)
  }
  const [core, pre] = npmVersion.split(/-(.*)/s)
  const have = core.split('.').map(Number)
  const need = NPM_STAGE_MINIMUM.split('.').map(Number)
  for (let at = 0; at < 3; at++) {
    if (have[at] !== need[at]) return have[at] > need[at]
  }
  return pre === undefined
}
