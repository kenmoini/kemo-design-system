#!/usr/bin/env node
// The consumer check: whether a packed @kenmoini/ui works in an app outside this workspace. It
// copies scripts/release/fixture, the consuming guide's app, into a new temporary folder outside
// the repository, points the app's @kenmoini/ui dependency at the tarball, and then installs it
// from the registry, generates its Panda output, checks its stylesheet, type-checks it and builds
// it with Next.js. Each step prints its name and how long it took; the first failure stops the
// run with that step's output.
//
//   node scripts/release/consumer-check.mjs [--keep] [<file.tgz>]
//
// Without a tarball it packs packages/ui first. It needs the network and takes minutes.
import { spawn } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { inspectTarball, packLibrary } from './check.mjs'
import { isMain } from './is-main.mjs'
import { PACKAGE_NAME } from './rules.mjs'

const HERE = path.dirname(fileURLToPath(import.meta.url))
const REPO = path.resolve(HERE, '../..')
export const FIXTURE_DIR = path.join(HERE, 'fixture')
// What installing or building in the fixture by hand would leave there: never copied, so the app
// always installs afresh.
const NOT_COPIED = new Set([
  'node_modules',
  'pnpm-lock.yaml',
  'styled-system',
  '.next',
  'next-env.d.ts',
  'tsconfig.tsbuildinfo',
])
const MINUTE = 60_000
const USAGE = `Usage: node scripts/release/consumer-check.mjs [--keep] [<file.tgz>]
  Installs the tarball (without one, a fresh pack of packages/ui) into a copy of
  scripts/release/fixture in a temporary folder, then runs panda codegen and cssgen, checks the
  stylesheet, runs tsc --noEmit and next build there. Needs the network. --keep leaves the folder
  after a pass; after a failure it is always left.`

/**
 * The rules the app's stylesheet must hold, by class name. The first is the app's own: Panda
 * found the variant in the app's JSX. The second is the library's alone: Panda read it from the
 * design system's build info. Each was picked from real output: an app that renders nothing from
 * the library has the second and not the first.
 */
export const STYLESHEET_RULES = [
  {
    className: 'button--size_2xl',
    why: "the button recipe's 2xl size, which the fixture's page passes and the library itself never does: Panda did not extract the app's own JSX",
  },
  {
    className: 'bg-grad_status',
    why: "an atomic class only the library's StatusLayout uses: the design system's build info (dist/panda/buildinfo.json) did not reach the app",
  },
]

/**
 * The fixture's manifest with its @kenmoini/ui dependency pointed at a tarball (`file:` and the
 * absolute path), every other field as the template has it.
 * @param {Record<string, any>} template the fixture's package.json
 * @param {string} tarball an absolute path
 */
export function fixtureManifest(template, tarball) {
  if (!path.isAbsolute(tarball)) throw new Error(`the tarball's path must be absolute: ${tarball}`)
  if (!template.dependencies || !(PACKAGE_NAME in template.dependencies)) {
    throw new Error(`the fixture's package.json does not depend on ${PACKAGE_NAME}`)
  }
  return {
    ...template,
    dependencies: { ...template.dependencies, [PACKAGE_NAME]: `file:${tarball}` },
  }
}

const escapeRegExp = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

/**
 * Whether a stylesheet has a rule whose selector names this class, minified or not. Panda writes
 * a class name with a backslash before each character an identifier may not hold
 * (`.fs_clamp\(64px\,_20vw\,_140px\)`), so the name is looked for in that form, as a whole name.
 * @param {string} css
 * @param {string} className as it appears in `class`, without the dot
 */
export function hasClassRule(css, className) {
  const escaped = className.replace(/[^a-zA-Z0-9_-]/g, (char) => `\\${char}`)
  return new RegExp(`(?<!\\\\)\\.${escapeRegExp(escaped)}(?![\\w-]|\\\\)`).test(css)
}

/**
 * What the stylesheet lacks of `STYLESHEET_RULES`, one sentence each; empty when it has both.
 * @param {string} css
 */
export function stylesheetProblems(css) {
  return STYLESHEET_RULES.filter(({ className }) => !hasClassRule(css, className)).map(
    ({ className, why }) => `no rule for .${className} (${why})`,
  )
}

function parseArguments(args) {
  let keep = false
  const files = []
  for (const arg of args) {
    if (arg === '--keep') keep = true
    else if (arg.startsWith('-')) throw new Error(USAGE)
    else files.push(arg)
  }
  if (files.length > 1) throw new Error(USAGE)
  return { keep, tarball: files[0] }
}

const seconds = (ms) => {
  if (ms < 59_950) return `${(ms / 1000).toFixed(1)}s`
  const whole = Math.round(ms / 1000)
  return `${Math.floor(whole / 60)}m ${String(whole % 60).padStart(2, '0')}s`
}

class StepFailure extends Error {
  constructor(message, output = '') {
    super(message)
    this.output = output
  }
}

/** Runs one step: prints its name, then `ok` and its duration, or `failed` and what it printed. */
async function step(name, run) {
  console.log(`[${name}] …`)
  const started = Date.now()
  try {
    const detail = await run()
    console.log(`[${name}] ok in ${seconds(Date.now() - started)}${detail ? `: ${detail}` : ''}`)
    return detail
  } catch (err) {
    console.error(`[${name}] failed in ${seconds(Date.now() - started)}: ${err.message}`)
    if (err.output) console.error(err.output.trimEnd())
    throw new StepFailure(`${name} failed`)
  }
}

// The process groups of the commands running now, so a timeout or Ctrl-C stops all they started.
const running = new Set()

function killGroup(pid, signal) {
  try {
    process.kill(-pid, signal)
  } catch {
    // Already gone.
  }
}

/**
 * Runs a command in its own process group and resolves with its exit and everything it printed,
 * stdout and stderr in the order they came. Past `timeout` the whole group is stopped.
 */
function runCommand(command, args, { cwd, timeout, env }) {
  return new Promise((resolve) => {
    const child = spawn(command, args, {
      cwd,
      env,
      detached: true,
      stdio: ['ignore', 'pipe', 'pipe'],
    })
    const chunks = []
    child.stdout.on('data', (chunk) => chunks.push(chunk))
    child.stderr.on('data', (chunk) => chunks.push(chunk))
    let timedOut = false
    let settled = false
    const timer = setTimeout(() => {
      timedOut = true
      killGroup(child.pid, 'SIGTERM')
      setTimeout(() => killGroup(child.pid, 'SIGKILL'), 10_000).unref()
    }, timeout)
    if (child.pid) running.add(child.pid)
    const finish = (result) => {
      if (settled) return
      settled = true
      clearTimeout(timer)
      running.delete(child.pid)
      resolve({ ...result, timedOut, output: Buffer.concat(chunks).toString('utf8') })
    }
    child.on('error', (error) => finish({ error }))
    child.on('close', (code, signal) => finish({ code, signal }))
  })
}

/** A step that runs a command in the app and fails on a non-zero exit or a timeout. */
function commandStep(name, command, args, { cwd, minutes, env }) {
  return step(name, async () => {
    const result = await runCommand(command, args, { cwd, env, timeout: minutes * MINUTE })
    if (result.error) throw new StepFailure(`${command} could not run: ${result.error.message}`)
    if (result.timedOut) {
      throw new StepFailure(`timed out after ${minutes} minutes and was stopped`, result.output)
    }
    if (result.code !== 0) {
      throw new StepFailure(
        `${[command, ...args].join(' ')} exited with ${result.code ?? result.signal}`,
        result.output,
      )
    }
  })
}

function installedVersion(app, name) {
  try {
    return JSON.parse(fs.readFileSync(path.join(app, 'node_modules', name, 'package.json'), 'utf8'))
      .version
  } catch {
    return 'not installed'
  }
}

function checkStylesheet(css) {
  const problems = stylesheetProblems(css)
  if (problems.length) throw new StepFailure(problems.join('; '))
  return `has ${STYLESHEET_RULES.map(({ className }) => `.${className}`).join(' and ')}`
}

async function main(args) {
  const { keep, tarball: given } = parseArguments(args)
  const started = Date.now()
  let root = null
  const makeRoot = () => {
    if (root) return root
    root = fs.mkdtempSync(path.join(os.tmpdir(), 'kenmoini-ui-consumer-'))
    const real = fs.realpathSync(root)
    if (`${real}${path.sep}`.startsWith(`${fs.realpathSync(REPO)}${path.sep}`)) {
      throw new Error(`the temporary folder ${real} is inside the repository: set TMPDIR elsewhere`)
    }
    return root
  }
  const stop = (signal) => {
    for (const pid of running) killGroup(pid, 'SIGKILL')
    console.error(`\nstopped by ${signal}${root ? `; the app is left at ${root}` : ''}`)
    process.exit(signal === 'SIGINT' ? 130 : 143)
  }
  process.once('SIGINT', stop)
  process.once('SIGTERM', stop)

  try {
    let tarball = given && path.resolve(given)
    if (!tarball) {
      await step('pack', () => {
        const destination = path.join(makeRoot(), 'pack')
        fs.mkdirSync(destination)
        tarball = packLibrary(destination)
        return path.basename(tarball)
      })
    }
    await step('tarball rules', () => {
      const { paths, manifest, problems } = inspectTarball(tarball)
      if (problems.length) {
        throw new StepFailure(
          `${problems.length} problem(s)`,
          problems.map((problem) => `  - ${problem}`).join('\n'),
        )
      }
      const files = paths.filter((entry) => !entry.endsWith('/')).length
      const kB = (fs.statSync(tarball).size / 1000).toFixed(1)
      return `${manifest.name}@${manifest.version}, ${files} files, ${kB} kB`
    })

    const app = path.join(makeRoot(), 'app')
    await step('fixture', () => {
      fs.cpSync(FIXTURE_DIR, app, {
        recursive: true,
        filter: (source) => !NOT_COPIED.has(path.basename(source)),
      })
      const manifestPath = path.join(app, 'package.json')
      const template = JSON.parse(fs.readFileSync(manifestPath, 'utf8'))
      fs.writeFileSync(
        manifestPath,
        `${JSON.stringify(fixtureManifest(template, tarball), null, 2)}\n`,
      )
      return app
    })

    // Next reports usage to Vercel unless told not to.
    const env = { ...process.env, NEXT_TELEMETRY_DISABLED: '1' }
    const inApp = (minutes) => ({ cwd: app, minutes, env })
    await commandStep('install', 'pnpm', ['install', '--no-frozen-lockfile'], inApp(10))
    console.log(
      `  ${['next', 'react', '@pandacss/dev', 'typescript']
        .map((name) => `${name} ${installedVersion(app, name)}`)
        .join(', ')}`,
    )
    // --max-warnings 0: a design system Panda could not load fully is a warning, not an error
    // (it falls back to extracting the library's shipped source), and here it is a failure.
    await commandStep(
      'panda codegen',
      'pnpm',
      ['exec', 'panda', 'codegen', '--max-warnings', '0'],
      inApp(3),
    )
    await commandStep(
      'panda cssgen',
      'pnpm',
      ['exec', 'panda', 'cssgen', '--max-warnings', '0'],
      inApp(3),
    )
    await step('stylesheet', () =>
      checkStylesheet(fs.readFileSync(path.join(app, 'styled-system/styles.css'), 'utf8')),
    )
    await commandStep('tsc --noEmit', 'pnpm', ['exec', 'tsc', '--noEmit'], inApp(10))
    await commandStep('next build', 'pnpm', ['exec', 'next', 'build'], inApp(15))
    // The built CSS comes through PostCSS, not cssgen: the same two rules must reach it.
    await step('built stylesheet', () => {
      const dir = path.join(app, '.next/static')
      const sheets = fs
        .readdirSync(dir, { recursive: true })
        .filter((file) => String(file).endsWith('.css'))
      if (!sheets.length) throw new StepFailure(`next build wrote no CSS under ${dir}`)
      return checkStylesheet(
        sheets.map((file) => fs.readFileSync(path.join(dir, file), 'utf8')).join('\n'),
      )
    })
  } catch (err) {
    if (!(err instanceof StepFailure)) throw err
    console.error(`consumer check failed after ${seconds(Date.now() - started)}`)
    if (root) console.error(`the temporary folder is left at ${root}`)
    return false
  } finally {
    process.off('SIGINT', stop)
    process.off('SIGTERM', stop)
  }

  if (keep) {
    console.log(`consumer check passed in ${seconds(Date.now() - started)}; kept ${root}`)
  } else {
    fs.rmSync(root, { recursive: true, force: true })
    console.log(`consumer check passed in ${seconds(Date.now() - started)}`)
  }
  return true
}

if (isMain(import.meta)) {
  main(process.argv.slice(2)).then(
    (passed) => {
      if (!passed) process.exitCode = 1
    },
    (err) => {
      console.error(err.message)
      process.exitCode = 1
    },
  )
}
