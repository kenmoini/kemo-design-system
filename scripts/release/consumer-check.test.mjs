import assert from 'node:assert/strict'
import { execFileSync, spawnSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { after, before, test } from 'node:test'
import { fileURLToPath } from 'node:url'
import {
  FIXTURE_DIR,
  NOT_COPIED,
  STYLESHEET_RULES,
  childEnv,
  fixtureManifest,
  hasClassRule,
  libraryPeerProblems,
  runCommand,
  stylesheetProblems,
} from './consumer-check.mjs'

const CLI = fileURLToPath(new URL('./consumer-check.mjs', import.meta.url))
const REPO = path.resolve(path.dirname(CLI), '../..')
const readJson = (file) => JSON.parse(fs.readFileSync(file, 'utf8'))

const TEMPLATE = {
  name: 'kenmoini-ui-consumer',
  private: true,
  dependencies: { '@kenmoini/ui': '^0.1.0', next: '^16.4.5', react: '^19.3.1' },
  devDependencies: { '@pandacss/dev': '^2.5.0', typescript: '~5.9.3' },
}

test('the rewritten manifest points @kenmoini/ui at the tarball and keeps every other field', () => {
  const before = structuredClone(TEMPLATE)
  const manifest = fixtureManifest(TEMPLATE, '/tmp/packs/kenmoini-ui-0.1.0.tgz')
  assert.equal(manifest.dependencies['@kenmoini/ui'], 'file:/tmp/packs/kenmoini-ui-0.1.0.tgz')
  assert.deepEqual(manifest, {
    ...TEMPLATE,
    dependencies: {
      ...TEMPLATE.dependencies,
      '@kenmoini/ui': 'file:/tmp/packs/kenmoini-ui-0.1.0.tgz',
    },
  })
  // Same key order as the template, and the template itself untouched.
  assert.deepEqual(Object.keys(manifest), Object.keys(TEMPLATE))
  assert.deepEqual(Object.keys(manifest.dependencies), Object.keys(TEMPLATE.dependencies))
  assert.deepEqual(TEMPLATE, before)
})

test('the rewrite refuses a relative tarball path and a template without the library', () => {
  assert.throws(() => fixtureManifest(TEMPLATE, 'kenmoini-ui-0.1.0.tgz'), /absolute/)
  const others = { ...TEMPLATE.dependencies }
  delete others['@kenmoini/ui']
  assert.throws(
    () => fixtureManifest({ ...TEMPLATE, dependencies: others }, '/tmp/x.tgz'),
    /@kenmoini\/ui/,
  )
  assert.throws(() => fixtureManifest({ name: 'x' }, '/tmp/x.tgz'), /@kenmoini\/ui/)
})

test("the fixture installs every peer the library declares, at this workspace's ranges", () => {
  const fixture = readJson(path.join(FIXTURE_DIR, 'package.json'))
  const ui = readJson(path.join(REPO, 'packages/ui/package.json'))
  const preview = readJson(path.join(REPO, 'apps/preview/package.json'))
  const installed = { ...fixture.dependencies, ...fixture.devDependencies }
  assert.ok('@kenmoini/ui' in fixture.dependencies)
  for (const peer of Object.keys(ui.peerDependencies)) {
    assert.ok(peer in installed, `the fixture does not install the peer ${peer}`)
  }
  for (const [name, range] of Object.entries(installed)) {
    if (name === '@kenmoini/ui') continue
    const workspace = preview.dependencies?.[name] ?? preview.devDependencies?.[name]
    assert.equal(range, workspace, `${name}: the fixture has ${range}, the preview ${workspace}`)
  }
})

test("the fixture's @kenmoini/ui range is ^<major>.<minor>.0 of the library's version", () => {
  // The consuming guide repeats this range. Under 0.x, ^0.1.0 excludes 0.2.0, so a range left
  // behind by a minor bump would have an app that follows the guide install the older minor.
  const { version } = readJson(path.join(REPO, 'packages/ui/package.json'))
  const [major, minor] = version.split('.')
  const fixture = readJson(path.join(FIXTURE_DIR, 'package.json'))
  assert.equal(
    fixture.dependencies['@kenmoini/ui'],
    `^${major}.${minor}.0`,
    `packages/ui is at ${version}: set "@kenmoini/ui" to "^${major}.${minor}.0" in scripts/release/fixture/package.json and in docs/consuming.md's package.json`,
  )
})

// A file's lines as the comparison below sees them: each line trimmed (indentation and trailing
// spaces aside), with blank lines and comment lines left out. A comment line is one that starts
// with `//` or `#`, or one that is a whole `/* … */` comment; the fixture's copies carry comments
// about the check, and the guide's blocks name their file in one.
const codeLines = (text) =>
  text
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line !== '' && !/^(?:\/\/|#)/.test(line) && !/^\/\*.*\*\/$/.test(line))

/** The contents of each fenced code block of a Markdown file, an indented fence included. */
function fencedBlocks(markdown) {
  const blocks = []
  let block = null
  for (const line of markdown.split('\n')) {
    if (/^\s*```/.test(line)) {
      if (block) {
        blocks.push(block.join('\n'))
        block = null
      } else {
        block = []
      }
    } else if (block) {
      block.push(line)
    }
  }
  return blocks
}

/** Every file of the fixture, as the check copies it, relative to the fixture's folder. */
function fixtureFiles(dir = FIXTURE_DIR) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    if (NOT_COPIED.has(entry.name)) return []
    const at = path.join(dir, entry.name)
    return entry.isDirectory() ? fixtureFiles(at) : [path.relative(FIXTURE_DIR, at)]
  })
}

test('every file of the fixture is shown whole in docs/consuming.md', () => {
  // The guide says the fixture is its app, file for file: each file must be one of its code
  // blocks, line for line, comments, blank lines and indentation aside (codeLines).
  const blocks = fencedBlocks(fs.readFileSync(path.join(REPO, 'docs/consuming.md'), 'utf8')).map(
    codeLines,
  )
  const files = fixtureFiles()
  assert.ok(files.includes('package.json'), `the fixture's files: ${files.join(', ')}`)
  for (const file of files) {
    const lines = codeLines(fs.readFileSync(path.join(FIXTURE_DIR, file), 'utf8'))
    if (blocks.some((block) => JSON.stringify(block) === JSON.stringify(lines))) continue
    // No block matches: compare with the one that shares the most lines, to show the difference.
    const nearest = blocks.reduce((best, block) =>
      block.filter((line) => lines.includes(line)).length >
      best.filter((line) => lines.includes(line)).length
        ? block
        : best,
    )
    assert.deepEqual(
      nearest,
      lines,
      `scripts/release/fixture/${file} is not shown whole in docs/consuming.md (its nearest block is compared)`,
    )
  }
})

test("the fixture's scripts run panda codegen first, without pre-hooks", () => {
  const { scripts } = readJson(path.join(FIXTURE_DIR, 'package.json'))
  for (const name of ['dev', 'build', 'typecheck']) {
    assert.match(scripts[name], /^panda codegen && /, name)
  }
  assert.deepEqual(
    Object.keys(scripts).filter((name) => name.startsWith('pre')),
    [],
  )
})

test('every child gets the environment without registry and workflow credentials', () => {
  const env = {
    PATH: '/usr/bin',
    HOME: '/home/someone',
    CI: 'true',
    NODE_AUTH_TOKEN: 'secret',
    NPM_TOKEN: 'secret',
    GITHUB_TOKEN: 'secret',
    GH_TOKEN: 'secret',
    ACTIONS_ID_TOKEN_REQUEST_TOKEN: 'secret',
    ACTIONS_ID_TOKEN_REQUEST_URL: 'https://example.invalid/token',
    ACTIONS_RUNTIME_TOKEN: 'secret',
    github_token: 'secret',
    // The variable the consuming and releasing guides have readers export for GitHub Packages.
    GITHUB_PACKAGES_TOKEN: 'secret',
    github_packages_token: 'secret',
    'npm_config_//registry.npmjs.org/:_authToken': 'secret',
    'NPM_CONFIG_//npm.pkg.github.com/:_AUTHTOKEN': 'secret',
    npm_config__auth: 'secret',
    'pnpm_config_//npm.pkg.github.com/:_authToken': 'secret',
    'npm_config_//npm.pkg.github.com/:_password': 'secret',
    'NPM_CONFIG_//registry.npmjs.org/:_PASSWORD': 'secret',
    npm_config__password: 'secret',
    'pnpm_config_//npm.pkg.github.com/:_password': 'secret',
    npm_config_username: 'someone',
    npm_config_registry: 'https://registry.npmjs.org/',
    npm_config_store_dir: '/store',
    pnpm_config_store_dir: '/store',
  }
  const before = { ...env }
  assert.deepEqual(childEnv(env), {
    PATH: '/usr/bin',
    HOME: '/home/someone',
    CI: 'true',
    npm_config_username: 'someone',
    npm_config_registry: 'https://registry.npmjs.org/',
    npm_config_store_dir: '/store',
    pnpm_config_store_dir: '/store',
    NEXT_TELEMETRY_DISABLED: '1',
  })
  assert.deepEqual(env, before)
})

// What `pnpm peers check --json` prints (pnpm 12.4), keyed by project folder.
const peersReport = (bad = {}, missing = {}) => ({
  '.': { bad, missing, conflicts: [], intersections: {} },
})
const library = { name: '@kenmoini/ui', version: '0.1.0' }
const unmet = (parents, wantedRange, foundVersion, optional = false) => ({
  parents,
  optional,
  wantedRange,
  foundVersion,
  resolvedFrom: [],
})

test("an unmet or missing peer range of the library is a problem; another package's is not", () => {
  assert.deepEqual(libraryPeerProblems(peersReport()), [])
  assert.deepEqual(
    libraryPeerProblems(
      peersReport({
        '@pandacss/dev': [unmet([library], '^3', '2.7.0')],
        react: [unmet([library], '>=20', '19.3.1')],
      }),
    ),
    [
      'unmet peer @pandacss/dev: @kenmoini/ui@0.1.0 wants ^3, the app has 2.7.0',
      'unmet peer react: @kenmoini/ui@0.1.0 wants >=20, the app has 19.3.1',
    ],
  )
  // The last parent is the package that declares the peer.
  const thirdParty = { name: 'recharts', version: '3.10.1' }
  assert.deepEqual(
    libraryPeerProblems(
      peersReport({
        react: [unmet([library, thirdParty], '>=20', '19.3.1')],
        'react-is': [unmet([thirdParty], '^18', '19.3.1')],
      }),
    ),
    [],
  )
  assert.deepEqual(
    libraryPeerProblems(
      peersReport(
        {},
        {
          'is-number': [{ parents: [library], optional: false, wantedRange: '^7.0.0' }],
          'left-pad': [{ parents: [library], optional: true, wantedRange: '^1.0.0' }],
        },
      ),
    ),
    ['missing peer is-number: @kenmoini/ui@0.1.0 wants ^7.0.0, the app has none'],
  )
})

test("a peers report without the app's entry, with its bad and missing objects, is refused", () => {
  // `{}` is what pnpm 12.4 prints when the app has no lockfile (a global `lockfile: false`): no
  // peer was checked, so it must not read as none unmet.
  for (const report of [
    {},
    null,
    undefined,
    [],
    'x',
    { '.': null },
    { '.': {} },
    { '.': { bad: {} } },
    { '.': { missing: {} } },
    { '.': { bad: [], missing: {} } },
    { '.': { bad: {}, missing: null } },
    { 'packages/app': { bad: {}, missing: {} } },
  ]) {
    assert.throws(
      () => libraryPeerProblems(report),
      /^Error: pnpm peers check --json printed no report for the app \(its "\." entry with "bad" and "missing" objects\), so the library's peer ranges were not checked/,
      JSON.stringify(report),
    )
  }
})

test('a timeout stops the command and everything it started', { timeout: 15_000 }, async (t) => {
  // A child that starts a grandchild, prints its pid and waits. Both outlive the time limit, and
  // both end by themselves after 20 seconds, so even a run cut short leaves nothing behind for long.
  const script = [
    "const { spawn } = require('node:child_process')",
    "const grandchild = spawn(process.execPath, ['-e', 'setTimeout(() => {}, 20_000)'], { stdio: 'ignore' })",
    'console.log(grandchild.pid)',
    'setTimeout(() => {}, 20_000)',
  ].join('\n')
  // runCommand starts the child as a process group's leader: whatever the assertions below find,
  // the group is stopped when the test ends.
  let group
  t.after(() => {
    if (!group) return
    try {
      process.kill(-group, 'SIGKILL')
    } catch {
      // Already gone, as it should be.
    }
  })
  const result = await runCommand(process.execPath, ['-e', script], {
    cwd: os.tmpdir(),
    env: process.env,
    timeout: 800,
  })
  group = result.pid
  assert.equal(result.timedOut, true)
  const grandchild = Number(result.output.trim())
  assert.ok(grandchild > 0, result.output)
  const alive = (pid) => {
    try {
      process.kill(pid, 0)
      return true
    } catch {
      return false
    }
  }
  for (let waited = 0; alive(grandchild) && waited < 2000; waited += 50) {
    await new Promise((resolve) => setTimeout(resolve, 50))
  }
  assert.equal(alive(result.pid), false, 'the child is still running')
  assert.equal(alive(grandchild), false, 'the grandchild is still running')
})

// What `panda cssgen` writes, cut down: unminified (as cssgen writes it) and minified (as the
// --minify flag and next build write it).
const RECIPE = '.button--size_2xl {\n    height: var(--sizes-16);\n  }'
const ATOMIC = '.bg-grad_status {\n    background-image: var(--gradients-status);\n  }'
const BASE =
  '@layer reset, base, tokens, recipes, utilities;\n.button {\n  display: inline-flex;\n}'
const sheet = (...rules) => [BASE, ...rules].join('\n')
const minify = (css) => css.replace(/\s*([{};:,])\s*/g, '$1').replace(/\n/g, '')

test('the stylesheet passes with the recipe rule and the library class, minified or not', () => {
  assert.deepEqual(stylesheetProblems(sheet(RECIPE, ATOMIC)), [])
  assert.deepEqual(stylesheetProblems(minify(sheet(RECIPE, ATOMIC))), [])
  assert.deepEqual(stylesheetProblems(`@layer recipes{${RECIPE}}@layer utilities{${ATOMIC}}`), [])
})

test('the stylesheet fails without the recipe rule or without the library class', () => {
  const [recipe, library] = STYLESHEET_RULES
  const noRecipe = stylesheetProblems(sheet(ATOMIC))
  assert.equal(noRecipe.length, 1)
  assert.match(noRecipe[0], new RegExp(`^no rule for \\.${recipe.className}`))
  const noLibrary = stylesheetProblems(minify(sheet(RECIPE)))
  assert.equal(noLibrary.length, 1)
  assert.match(noLibrary[0], new RegExp(`^no rule for \\.${library.className}`))
  assert.equal(stylesheetProblems(sheet()).length, 2)
  assert.equal(stylesheetProblems('').length, 2)
})

test('a class counts only as a whole class name in a selector', () => {
  assert.equal(hasClassRule('.bg-grad_status{}', 'bg-grad_status'), true)
  assert.equal(hasClassRule('.dark .bg-grad_status, .x{}', 'bg-grad_status'), true)
  assert.equal(hasClassRule(':where(.bg-grad_status){}', 'bg-grad_status'), true)
  assert.equal(hasClassRule('.bg-grad_statusbar{}', 'bg-grad_status'), false)
  assert.equal(hasClassRule('.bg-grad_status-x{}', 'bg-grad_status'), false)
  assert.equal(hasClassRule('.xbg-grad_status{}', 'bg-grad_status'), false)
  assert.equal(hasClassRule('.bg-grad_status\\:hover{}', 'bg-grad_status'), false)
  assert.equal(hasClassRule('div{content:"bg-grad_status"}', 'bg-grad_status'), false)
  // Panda escapes the characters a class name may not hold: `fontSize: 'clamp(64px, 20vw, 140px)'`.
  const clamp = 'fs_clamp(64px,_20vw,_140px)'
  assert.equal(hasClassRule('.fs_clamp\\(64px\\,_20vw\\,_140px\\) {}', clamp), true)
  assert.equal(hasClassRule('.fs_clamp\\(64px\\,_20vw\\,_140px\\){}', clamp), true)
  assert.equal(hasClassRule('.fs_clamp(64px,_20vw,_140px){}', clamp), false)
})

// The CLI, without the network: everything here stops before a temporary folder is made.
let tmp

before(() => {
  tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'consumer-check-test-'))
})

after(() => {
  fs.rmSync(tmp, { recursive: true, force: true })
})

const run = (args) => spawnSync(process.execPath, [CLI, ...args], { encoding: 'utf8' })

test('an unknown option or a second tarball prints the usage and exits 1', () => {
  for (const args of [['--nope'], ['a.tgz', 'b.tgz'], ['--keep', 'a.tgz', 'b.tgz']]) {
    const result = run(args)
    assert.equal(result.status, 1, args.join(' '))
    assert.match(result.stderr, /^Usage:/, args.join(' '))
    assert.equal(result.stdout, '', args.join(' '))
  }
})

test('a tarball that breaks the tarball rules fails before anything is installed', () => {
  const dir = path.join(tmp, 'tree')
  fs.mkdirSync(path.join(dir, 'package/src'), { recursive: true })
  fs.writeFileSync(
    path.join(dir, 'package/package.json'),
    '{"name":"@kenmoini/ui","version":"0.1.0"}',
  )
  fs.writeFileSync(path.join(dir, 'package/src/index.ts'), 'export {}')
  const file = path.join(tmp, 'broken.tgz')
  execFileSync('tar', ['-czf', file, '-C', dir, 'package'], {
    env: { ...process.env, COPYFILE_DISABLE: '1' },
  })
  const result = run([file])
  assert.equal(result.status, 1)
  assert.match(result.stdout, /^\[tarball rules\] /m)
  assert.match(result.stderr, /\[tarball rules\] failed/)
  assert.match(result.stderr, /missing: package\/dist\/panda\/buildinfo\.json/)
  assert.doesNotMatch(result.stdout + result.stderr, /\[install\]/)
  assert.doesNotMatch(result.stdout + result.stderr, /left at/)

  const nowhere = run([path.join(tmp, 'no-such.tgz')])
  assert.equal(nowhere.status, 1)
  assert.match(nowhere.stderr, /\[tarball rules\] failed/)
})
