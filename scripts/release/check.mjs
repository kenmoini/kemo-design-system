#!/usr/bin/env node
// The release rules from the command line. Each command prints one answer, or the problems it found
// and exits 1. Nothing here talks to a registry: `state` reads an answer the caller fetched.
//
//   node scripts/release/check.mjs pack-check
//   node scripts/release/check.mjs tarball <file.tgz>
//   node scripts/release/check.mjs tag <tag>
//   node scripts/release/check.mjs dist-tag <version>
//   node scripts/release/check.mjs integrity <file.tgz>
//   node scripts/release/check.mjs state <answer | -> <file.tgz>
import { execFileSync, spawnSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  distTag,
  integrityOf,
  parseRegistryAnswer,
  registryState,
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
  node scripts/release/check.mjs state <answer|-> <file.tgz>
      prints absent, same or different. <answer> is what \`npm view <name>@<version> --json\` printed
      on stdout, passed as one argument, or - to read it from stdin. The release workflow passes that
      whole version document, never a single field. npm's E404 error is absent; an empty answer
      (npm printed nothing) and any other error exit 1.`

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

/** Reads a tarball and applies the tarball rules. */
export function inspectTarball(file) {
  const paths = listTarball(file)
  const manifest = readTarballJson(file, paths, 'package/package.json')
  const libManifest = readTarballJson(file, paths, 'package/dist/panda/lib.json')
  return { paths, manifest, problems: tarballProblems(paths, manifest, libManifest) }
}

/** Packs packages/ui into `destination` with `pnpm pack` (which runs its prepack) and returns the tarball's path. */
export function packLibrary(destination) {
  const result = spawnSync('pnpm', ['pack', '--pack-destination', destination], {
    cwd: UI_ROOT,
    encoding: 'utf8',
    maxBuffer: MAX_BUFFER,
  })
  if (result.error) throw new Error(`pnpm pack could not run: ${result.error.message}`)
  if (result.status !== 0) {
    throw new Error(`pnpm pack failed (exit ${result.status}):\n${result.stdout}${result.stderr}`)
  }
  const tarballs = fs.readdirSync(destination).filter((name) => name.endsWith('.tgz'))
  if (tarballs.length !== 1) {
    throw new Error(`expected one tarball in ${destination}, found ${tarballs.length}`)
  }
  return path.join(destination, tarballs[0])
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
    case 'state': {
      const [answer, file] = need(2)
      const live = parseRegistryAnswer(answer === '-' ? fs.readFileSync(0, 'utf8') : answer)
      console.log(registryState(live, integrityOf(fs.readFileSync(file))))
      return true
    }
    default:
      throw new Error(USAGE)
  }
}

/** Whether node was asked to run this file. Node runs a main module from its real path, so both
 * sides are compared as real paths: through a symlinked checkout or a symlinked folder such as
 * macOS's /tmp, a plain comparison would skip main() and exit 0 having checked nothing. */
function isMain() {
  if (!process.argv[1]) return false
  try {
    return fs.realpathSync(process.argv[1]) === fs.realpathSync(fileURLToPath(import.meta.url))
  } catch {
    return false
  }
}

if (isMain()) {
  try {
    if (!main(process.argv.slice(2))) process.exitCode = 1
  } catch (err) {
    console.error(err.message)
    process.exitCode = 1
  }
}
