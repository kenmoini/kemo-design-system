// The rules a release of @kenmoini/ui must obey, as pure functions: what a packed tarball may and must
// hold, which tag releases which version, which dist-tag a version goes out under, and whether a
// registry already has the bytes being sent. `check.mjs` is their command line; the release workflow
// and `make release-check-quick` call it.
import { createHash } from 'node:crypto'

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
    const kind = testKind(file)
    if (kind) problems.push(`${kind}: ${file}`)
  }
  const present = new Set(paths)
  for (const file of REQUIRED_FILES) if (!present.has(file)) problems.push(`missing: ${file}`)

  if (manifest?.name !== PACKAGE_NAME) {
    problems.push(`package.json names ${JSON.stringify(manifest?.name)}, not "${PACKAGE_NAME}"`)
  }
  if (libManifest?.name !== PACKAGE_NAME) {
    problems.push(
      `dist/panda/lib.json names ${JSON.stringify(libManifest?.name)}, not "${PACKAGE_NAME}"`,
    )
  }
  if (manifest && libManifest && manifest.version !== libManifest.version) {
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
  for (const field of DEPENDENCY_FIELDS) {
    for (const [name, range] of Object.entries(manifest?.[field] ?? {})) {
      if (String(range).startsWith('workspace:')) {
        problems.push(
          `package.json keeps a workspace range: ${field}[${JSON.stringify(name)}] is ${JSON.stringify(range)}`,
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
 * on stdout: the version's document, its `dist` object (`… dist --json`) or its integrity string
 * (`… dist.integrity --json`). Nothing at all, or npm's E404 error (npm 11 answers E404 both for a
 * version the package lacks and for a package that does not exist), is absent: null. Any other
 * error, or anything else, throws: absent is what lets a publish go ahead, so it is never a guess.
 * @param {string} answer
 * @returns {{ integrity?: string } | null}
 */
export function parseRegistryAnswer(answer) {
  const text = String(answer ?? '').trim()
  if (text === '') return null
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
    if (value.dist && typeof value.dist === 'object') return { integrity: value.dist.integrity }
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
 * there: nothing to do) or `different` (other bytes under this version, or no hash to compare).
 * @param {{ integrity?: string } | null} live
 * @param {string} artifactIntegrity
 * @returns {'absent' | 'same' | 'different'}
 */
export function registryState(live, artifactIntegrity) {
  if (typeof artifactIntegrity !== 'string' || artifactIntegrity === '') {
    throw new Error("the artifact's integrity is empty")
  }
  if (live == null) return 'absent'
  return live.integrity === artifactIntegrity ? 'same' : 'different'
}
