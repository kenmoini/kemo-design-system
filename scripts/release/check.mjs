#!/usr/bin/env node
// The release rules from the command line. Each command prints one answer, or the problems it found
// and exits 1. Nothing here talks to a registry: `state` reads an answer the caller fetched.
//
//   node scripts/release/check.mjs pack-check
//   node scripts/release/check.mjs tarball <file.tgz>
//   node scripts/release/check.mjs tag <tag>
//   node scripts/release/check.mjs dist-tag <version>
//   node scripts/release/check.mjs integrity <file.tgz>
//   node scripts/release/check.mjs npm-stage <npm-version>
//   node scripts/release/check.mjs state <answer | -> <file.tgz>
//   node scripts/release/check.mjs earlier-artifact <answer | ->
//   node scripts/release/check.mjs repack <earlier.tgz> <file.tgz>
//   node scripts/release/check.mjs earlier-sends <true|false> <jobs.json>...
import { execFileSync, spawnSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { isMain } from './is-main.mjs'
import {
  NPM_STAGE_MINIMUM,
  RELEASE_ARTIFACT,
  distTag,
  earlierArtifact,
  earlierSends,
  integrityOf,
  npmCanStage,
  parseRegistryAnswer,
  registryState,
  repackState,
  tagMatchesVersion,
  tarballProblems,
  versionForTag,
} from './rules.mjs'

const UI_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../packages/ui')
const MAX_BUFFER = 64 * 1024 * 1024
const USAGE = `Usage:
  node scripts/release/check.mjs pack-check               pack packages/ui into a temporary folder, then check it as tarball does
  node scripts/release/check.mjs tarball <file.tgz>       the problems in a packed tarball (exit 1 if any)
  node scripts/release/check.mjs tag <tag>                prints the version when the tag (vX.Y.Z) names packages/ui's version, else exit 1
  node scripts/release/check.mjs dist-tag <version>       prints latest, or next for a pre-release
  node scripts/release/check.mjs integrity <file.tgz>     prints the sha512- integrity string npm records for the file
  node scripts/release/check.mjs npm-stage <npm-version>  prints the version when that npm has npm stage publish (${NPM_STAGE_MINIMUM} or later), else exit 1
  node scripts/release/check.mjs state <answer|-> <file.tgz>
      prints absent, same or different. <answer> is what \`npm view <name>@<version> --json\` printed
      on stdout, passed as one argument, or - to read it from stdin. The release workflow passes that
      whole version document, never a single field. npm's E404 error is absent; an empty answer
      (npm printed nothing), any other error, a live document of another name or version than the
      tarball's, and a live version without a sha512 integrity exit 1.
  node scripts/release/check.mjs earlier-artifact <answer|->
      prints the id of the run's ${RELEASE_ARTIFACT} artifact, or none. <answer> is what
      GET /repos/{owner}/{repo}/actions/runs/{run_id}/artifacts?name=${RELEASE_ARTIFACT} returned, or - for
      stdin. An answer that is not a whole artifact list, an expired artifact or several exit 1.
  node scripts/release/check.mjs repack <earlier.tgz> <file.tgz>
      prints same when the two tarballs have the same integrity, else names both and exits 1.
  node scripts/release/check.mjs earlier-sends <true|false> <jobs.json>...
      for a later attempt that found no earlier tarball: each file is what
      GET /repos/{owner}/{repo}/actions/runs/{run_id}/attempts/{n}/jobs returned for an earlier
      attempt, attempt 1 first; true when this run is a release (a tag push). Prints none, or notes
      a dry run's earlier sends; exits 1 when a release's earlier attempt sent (a sending job
      succeeded or never completed), and on an answer that is not a whole job list.`

/** The file list of a tarball, as `tar -tzf` prints it. */
export function listTarball(file) {
  return execFileSync('tar', ['-tzf', file], { encoding: 'utf8', maxBuffer: MAX_BUFFER })
    .split('\n')
    .filter(Boolean)
}

/** Parses one JSON member of a tarball, or returns null when the tarball lacks it. */
function readTarballJson(file, paths, member) {
  if (!paths.includes(member)) return null
  const text = execFileSync('tar', ['-xzOf', file, member], {
    encoding: 'utf8',
    maxBuffer: MAX_BUFFER,
  })
  try {
    return JSON.parse(text)
  } catch (err) {
    throw new Error(`${member} in ${file} is not JSON: ${err.message}`, { cause: err })
  }
}

/** A tarball's package/package.json, parsed; throws when it has none. */
function tarballManifest(file) {
  const manifest = readTarballJson(file, listTarball(file), 'package/package.json')
  if (!manifest) throw new Error(`${file} has no package/package.json`)
  return manifest
}

/** Reads a tarball and applies the tarball rules. */
export function inspectTarball(file) {
  const paths = listTarball(file)
  const manifest = readTarballJson(file, paths, 'package/package.json')
  const libManifest = readTarballJson(file, paths, 'package/dist/panda/lib.json')
  return { paths, manifest, problems: tarballProblems(paths, manifest, libManifest) }
}

/** The command that packs packages/ui into `destination`: `pnpm pack`, which runs its prepack. */
export function packCommand(destination) {
  return { command: 'pnpm', args: ['pack', '--pack-destination', destination], cwd: UI_ROOT }
}

/** The path of the one tarball a pack wrote into `destination`. */
export function packedTarball(destination) {
  const tarballs = fs.readdirSync(destination).filter((name) => name.endsWith('.tgz'))
  if (tarballs.length !== 1) {
    throw new Error(`expected one tarball in ${destination}, found ${tarballs.length}`)
  }
  return path.join(destination, tarballs[0])
}

const PACK_MINUTES = 5

/**
 * Packs packages/ui into `destination` and returns the tarball's path. A pack still running after
 * five minutes is stopped (pnpm itself: spawnSync cannot reach the processes it started).
 */
export function packLibrary(destination) {
  const { command, args, cwd } = packCommand(destination)
  const result = spawnSync(command, args, {
    cwd,
    encoding: 'utf8',
    maxBuffer: MAX_BUFFER,
    timeout: PACK_MINUTES * 60_000,
  })
  if (result.error?.code === 'ETIMEDOUT') {
    throw new Error(`pnpm pack did not finish within ${PACK_MINUTES} minutes and was stopped`)
  }
  if (result.error) throw new Error(`pnpm pack could not run: ${result.error.message}`)
  if (result.status !== 0) {
    throw new Error(`pnpm pack failed (exit ${result.status}):\n${result.stdout}${result.stderr}`)
  }
  return packedTarball(destination)
}

/** Prints a tarball's problems, or one line saying it is clean. Returns whether it is clean. */
function reportTarball(file, label = file) {
  const { paths, manifest, problems } = inspectTarball(file)
  if (problems.length) {
    console.error(`${label}: ${problems.length} problem(s):`)
    for (const problem of problems) console.error(`  - ${problem}`)
    return false
  }
  const files = paths.filter((entry) => !entry.endsWith('/')).length
  const kB = (fs.statSync(file).size / 1000).toFixed(1)
  console.log(
    `${label}: ${manifest.name}@${manifest.version}, ${files} files, ${kB} kB: no problems`,
  )
  return true
}

function readVersion() {
  return JSON.parse(fs.readFileSync(path.join(UI_ROOT, 'package.json'), 'utf8')).version
}

function main(args) {
  const [command, ...rest] = args
  const need = (count) => {
    if (rest.length !== count) throw new Error(USAGE)
    return rest
  }
  switch (command) {
    case 'pack-check': {
      need(0)
      const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'kenmoini-ui-pack-'))
      try {
        const file = packLibrary(dir)
        return reportTarball(file, `pack-check ${path.basename(file)}`)
      } finally {
        fs.rmSync(dir, { recursive: true, force: true })
      }
    }
    case 'tarball': {
      const [file] = need(1)
      return reportTarball(file)
    }
    case 'tag': {
      const [tag] = need(1)
      const version = readVersion()
      if (tagMatchesVersion(tag, version)) {
        console.log(version)
        return true
      }
      const tagged = versionForTag(tag)
      console.error(
        tagged === null
          ? `${JSON.stringify(tag)} is not a release tag (vX.Y.Z or vX.Y.Z-pre.N)`
          : `tag ${tag} names ${tagged}, but packages/ui/package.json is version ${version}`,
      )
      return false
    }
    case 'dist-tag': {
      const [version] = need(1)
      console.log(distTag(version))
      return true
    }
    case 'integrity': {
      const [file] = need(1)
      console.log(integrityOf(fs.readFileSync(file)))
      return true
    }
    case 'npm-stage': {
      const [version] = need(1)
      if (npmCanStage(version)) {
        console.log(version)
        return true
      }
      console.error(
        `npm ${version} cannot stage: npm stage publish needs npm ${NPM_STAGE_MINIMUM} or later. Install a newer npm before staging (npm install --global npm@<version>)`,
      )
      return false
    }
    case 'state': {
      const [answer, file] = need(2)
      const live = parseRegistryAnswer(answer === '-' ? fs.readFileSync(0, 'utf8') : answer)
      const { name, version } = tarballManifest(file)
      console.log(registryState(live, integrityOf(fs.readFileSync(file)), { name, version }))
      return true
    }
    case 'earlier-sends': {
      const [flag, ...files] = rest
      if (!['true', 'false'].includes(flag) || files.length === 0) throw new Error(USAGE)
      const release = flag === 'true'
      const { sends, refuse } = earlierSends(
        files.map((file) => fs.readFileSync(file, 'utf8')),
        release,
      )
      const listed = sends
        .map(({ attempt, job, outcome }) => `attempt ${attempt}'s ${job} ${outcome}`)
        .join(', ')
      if (refuse) {
        console.error(
          `${listed}, so a registry may hold an earlier attempt's tarball, and this attempt (${files.length + 1}) has no earlier tarball to compare its pack with ("Re-run all jobs" removes it): it uploads and sends nothing. A re-run cannot finish this release; finish it by hand or release the next version (Retrying in docs/releasing.md)`,
        )
        return false
      }
      console.log(sends.length ? `dry run: ${listed}, and a dry run sends nothing` : 'none')
      return true
    }
    case 'earlier-artifact': {
      const [answer] = need(1)
      const artifact = earlierArtifact(answer === '-' ? fs.readFileSync(0, 'utf8') : answer)
      console.log(artifact ? artifact.id : 'none')
      return true
    }
    case 'repack': {
      const [earlierFile, file] = need(2)
      const earlier = integrityOf(fs.readFileSync(earlierFile))
      const packed = integrityOf(fs.readFileSync(file))
      if (repackState(earlier, packed) === 'same') {
        console.log('same')
        return true
      }
      console.error(
        `this attempt packed ${packed}, but an earlier attempt of this run uploaded ${earlier}. That attempt may already have sent its bytes to a registry, so this attempt uploads and sends nothing. A re-run hits this again; see Retrying in docs/releasing.md for the one case where deleting the run's ${RELEASE_ARTIFACT} artifact is safe, and for finishing the release by hand or releasing the next version`,
      )
      return false
    }
    default:
      throw new Error(USAGE)
  }
}

if (isMain(import.meta)) {
  try {
    if (!main(process.argv.slice(2))) process.exitCode = 1
  } catch (err) {
    console.error(err.message)
    process.exitCode = 1
  }
}
