#!/usr/bin/env node
// The consumer check: whether a packed @kenmoini/ui works in an app outside this workspace. It
// copies scripts/release/fixture, a minimal Next.js app that uses the library with Panda, into a
// new temporary folder outside the repository, points the app's @kenmoini/ui dependency at the
// tarball, and then installs it from the registry, generates its Panda output, checks its
// stylesheet, type-checks it and builds it with Next.js. Each step prints its name and how long it
// took; the first failure stops the run with that step's output.
//
//   node scripts/release/consumer-check.mjs [--keep] [<file.tgz>]
//
// Without a tarball it packs packages/ui first. It needs the network and takes minutes.
import { spawn } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { inspectTarball, packCommand, packedTarball } from './check.mjs'
import { isMain } from './is-main.mjs'
import { PACKAGE_NAME } from './rules.mjs'

const HERE = path.dirname(fileURLToPath(import.meta.url))
const REPO = path.resolve(HERE, '../..')
export const FIXTURE_DIR = path.join(HERE, 'fixture')
// What installing or building in the fixture by hand would leave there: never copied, so the app
// always installs afresh.
export const NOT_COPIED = new Set([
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
  stylesheet, runs next typegen, tsc --noEmit and next build there. Needs the network. --keep
  leaves the folder after a pass; after a failure it is always left.`
// Variables that carry a registry token or a workflow's credentials. No child needs one: the app
// installs public packages, and nothing here publishes. GITHUB_PACKAGES_TOKEN is the one the
// consuming guide has readers export for a user config's `${…}`; with it unset, pnpm 12.4 and npm 11
// still install from npmjs.org without a warning.
const CREDENTIALS = new Set([
  'NODE_AUTH_TOKEN',
  'NPM_TOKEN',
  'GITHUB_TOKEN',
  'GH_TOKEN',
  'GITHUB_PACKAGES_TOKEN',
  'ACTIONS_ID_TOKEN_REQUEST_TOKEN',
  'ACTIONS_ID_TOKEN_REQUEST_URL',
  'ACTIONS_RUNTIME_TOKEN',
])
// npm and pnpm read settings from npm_config_* and pnpm_config_* variables, a registry's
// `_authToken`, `_auth` and `_password` among them.
const CONFIG_AUTH = /^p?npm_config_.*_(?:auth|password)/i
const SIGNAL_EXIT_CODES = { SIGHUP: 129, SIGINT: 130, SIGTERM: 143 }

/**
 * The rules the app's stylesheet must hold, by class name. The first is the app's own: Panda
 * found the variant in the app's JSX. The second is the library's alone: the library's own styles
 * reached the app, from its build info or from the shipped sources Panda falls back to (that the
 * build info itself was used is what `--max-warnings 0` on panda codegen and cssgen shows). Each
 * was picked from real output: an app that renders nothing from the library has the second and
 * not the first.
 *
 * The first proves the app's extraction only while the library cannot produce it itself: a
 * `staticCss` in packages/ui/panda.config.ts (baked into the preset every app loads), or a
 * `size="2xl"` passed to a button-family component (Button, IconButton, CloseButton, ButtonGroup,
 * LinkButton, ActionButton) in the library's non-test source, would make it pass for the wrong
 * reason. Pick another variant the library never renders if either happens.
 */
export const STYLESHEET_RULES = [
  {
    className: 'button--size_2xl',
    why: "the button recipe's 2xl size, which the fixture's page passes and the library itself never does: Panda did not extract the app's own JSX",
  },
  {
    className: 'bg-grad_status',
    why: "an atomic class only the library's StatusLayout uses: the library's own styles reached the app neither from its build info nor from its shipped sources",
  },
]

/**
 * The environment every command the check runs gets: this process's, without the variables that
 * carry a registry token or a workflow's credentials (`CREDENTIALS`, and any npm_config_* or
 * pnpm_config_* variable naming `_auth`, `_authToken` or `_password`, in any case), and with
 * Next.js's usage reports off. Registry credentials in the user's own config file (`~/.npmrc`) are
 * not variables, and pnpm still reads them.
 * @param {Record<string, string | undefined>} env
 */
export function childEnv(env) {
  const kept = Object.entries(env).filter(
    ([name]) => !CREDENTIALS.has(name.toUpperCase()) && !CONFIG_AUTH.test(name),
  )
  return { ...Object.fromEntries(kept), NEXT_TELEMETRY_DISABLED: '1' }
}

/**
 * The peer problems that are the library's, one line each, from what `pnpm peers check --json`
 * prints: an installed version outside a range @kenmoini/ui declares (`bad`), or a non-optional
 * peer of it that is not installed (`missing`). A package's issues name the chain of packages that
 * leads to it in `parents`, the one declaring the peer last; other packages' issues are not this
 * check's to fail on. A report without the app's own entry (`"."`) holding `bad` and `missing`
 * objects throws: pnpm prints `{}` when the app has no lockfile (a global `lockfile: false`), and
 * then no peer was checked at all.
 * @param {Record<string, { bad?: object, missing?: object }>} report keyed by project folder
 */
export function libraryPeerProblems(report) {
  const isObject = (value) => Boolean(value) && typeof value === 'object' && !Array.isArray(value)
  const app = isObject(report) && Object.hasOwn(report, '.') ? report['.'] : undefined
  if (!isObject(app) || !isObject(app.bad) || !isObject(app.missing)) {
    const text = JSON.stringify(report) ?? String(report)
    const shown = text.length > 200 ? `${text.slice(0, 200)}…` : text
    throw new Error(
      `pnpm peers check --json printed no report for the app (its "." entry with "bad" and "missing" objects), so the library's peer ranges were not checked: ${shown}`,
    )
  }
  const problems = []
  for (const project of Object.values(report ?? {})) {
    for (const [kind, issues] of [
      ['unmet', project?.bad],
      ['missing', project?.missing],
    ]) {
      for (const [peer, entries] of Object.entries(issues ?? {})) {
        for (const { parents = [], optional, wantedRange, foundVersion } of entries) {
          const declarer = parents.at(-1)
          if (declarer?.name !== PACKAGE_NAME || (kind === 'missing' && optional)) continue
          problems.push(
            `${kind} peer ${peer}: ${declarer.name}@${declarer.version} wants ${wantedRange}, the app has ${foundVersion ?? 'none'}`,
          )
        }
      }
    }
  }
  return problems
}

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
 * Runs a command in its own process group and resolves with its pid, its exit, its stdout, and
 * everything it printed (`output`: stdout and stderr in the order they came). Past `timeout`
 * (milliseconds) the whole group is stopped: SIGTERM, then SIGKILL ten seconds later.
 */
export function runCommand(command, args, { cwd, timeout, env }) {
  return new Promise((resolve) => {
    const child = spawn(command, args, {
      cwd,
      env,
      detached: true,
      stdio: ['ignore', 'pipe', 'pipe'],
    })
    const chunks = []
    const stdout = []
    child.stdout.on('data', (chunk) => {
      chunks.push(chunk)
      stdout.push(chunk)
    })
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
      resolve({
        ...result,
        pid: child.pid,
        timedOut,
        stdout: Buffer.concat(stdout).toString('utf8'),
        output: Buffer.concat(chunks).toString('utf8'),
      })
    }
    child.on('error', (error) => finish({ error }))
    child.on('close', (code, signal) => finish({ code, signal }))
  })
}

/**
 * Runs a command for a step and returns its result (`runCommand`'s); throws on a timeout, and on an
 * exit other than 0 unless `allowExit` lists it.
 */
async function runChecked(command, args, { cwd, minutes, allowExit = [] }) {
  const result = await runCommand(command, args, {
    cwd,
    env: childEnv(process.env),
    timeout: minutes * MINUTE,
  })
  if (result.error) throw new StepFailure(`${command} could not run: ${result.error.message}`)
  if (result.timedOut) {
    throw new StepFailure(
      `${[command, ...args].join(' ')} did not finish within ${minutes} minutes and was stopped`,
      result.output,
    )
  }
  if (result.code !== 0 && !allowExit.includes(result.code)) {
    throw new StepFailure(
      `${[command, ...args].join(' ')} exited with ${result.code ?? result.signal}`,
      result.output,
    )
  }
  return result
}

/** A step that runs one command and fails on a non-zero exit or a timeout. */
function commandStep(name, command, args, options) {
  return step(name, async () => {
    await runChecked(command, args, options)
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
    // Checked before anything is made, so a refusal leaves nothing in the repository.
    const tmp = fs.realpathSync(os.tmpdir())
    if (`${tmp}${path.sep}`.startsWith(`${fs.realpathSync(REPO)}${path.sep}`)) {
      throw new Error(`the temporary folder ${tmp} is inside the repository: set TMPDIR elsewhere`)
    }
    root = fs.mkdtempSync(path.join(tmp, 'kenmoini-ui-consumer-'))
    return root
  }
  const stop = (signal) => {
    for (const pid of running) killGroup(pid, 'SIGKILL')
    console.error(`\nstopped by ${signal}${root ? `; the app is left at ${root}` : ''}`)
    process.exit(SIGNAL_EXIT_CODES[signal])
  }
  for (const signal of Object.keys(SIGNAL_EXIT_CODES)) process.once(signal, stop)

  try {
    let tarball = given && path.resolve(given)
    if (!tarball) {
      await step('pack', async () => {
        const destination = path.join(makeRoot(), 'pack')
        fs.mkdirSync(destination)
        const { command, args, cwd } = packCommand(destination)
        await runChecked(command, args, { cwd, minutes: 5 })
        tarball = packedTarball(destination)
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

    let app
    await step('fixture', () => {
      app = path.join(makeRoot(), 'app')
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

    const inApp = (minutes, more) => ({ cwd: app, minutes, ...more })
    await step('install', async () => {
      await runChecked('pnpm', ['install', '--no-frozen-lockfile'], inApp(10))
      // pnpm only warns about a peer range it could not meet, and exits 1 from `peers check`
      // for anyone's; the library's own are what fail here.
      const report = await runChecked(
        'pnpm',
        ['peers', 'check', '--json'],
        inApp(3, { allowExit: [1] }),
      )
      let parsed
      try {
        parsed = JSON.parse(report.stdout)
      } catch {
        throw new StepFailure('pnpm peers check --json did not print JSON', report.output)
      }
      let problems
      try {
        problems = libraryPeerProblems(parsed)
      } catch (err) {
        throw new StepFailure(err.message, report.output)
      }
      if (problems.length) {
        throw new StepFailure(
          `${problems.length} peer range(s) of ${PACKAGE_NAME} not met`,
          problems.map((problem) => `  - ${problem}`).join('\n'),
        )
      }
      return ['next', 'react', '@pandacss/dev', 'typescript']
        .map((name) => `${name} ${installedVersion(app, name)}`)
        .join(', ')
    })
    // --max-warnings 0: when Panda cannot use the design system's build info (missing, unreadable,
    // another schema) or the app's class-name options differ from the library's, it warns and
    // extracts the library's shipped sources instead. Here that warning is a failure.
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
    // next typegen writes next-env.d.ts and the route types, as next build does before its own
    // type-check, so tsc sees the app as Next does: Next's `declare module '*.css'` among them,
    // which the app's `import './globals.css'` needs under the flag below.
    await commandStep('next typegen', 'pnpm', ['exec', 'next', 'typegen'], inApp(3))
    // --noUncheckedSideEffectImports: an `import 'x'` that resolves to nothing is an error too.
    // On the command line, so the app's tsconfig.json stays the one a reader would write.
    await commandStep(
      'tsc --noEmit',
      'pnpm',
      ['exec', 'tsc', '--noEmit', '--noUncheckedSideEffectImports'],
      inApp(10),
    )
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
    for (const signal of Object.keys(SIGNAL_EXIT_CODES)) process.off(signal, stop)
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
