import assert from 'node:assert/strict'
import { execFileSync, spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { after, before, test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { packedTarball } from './check.mjs'
import { REQUIRED_PEERS } from './rules.mjs'

// The CLI as the release workflow runs it: `node scripts/release/check.mjs <command> …`, against
// small tarballs built here with `tar`. `pack-check` is left out: it runs the library's build.
const CLI = fileURLToPath(new URL('./check.mjs', import.meta.url))
const REPO = path.resolve(path.dirname(CLI), '../..')
const VERSION = JSON.parse(
  fs.readFileSync(path.join(REPO, 'packages/ui/package.json'), 'utf8'),
).version

let tmp
let good
let bad

const run = (args, { cli = CLI, input = '' } = {}) =>
  spawnSync(process.execPath, [cli, ...args], { encoding: 'utf8', input })

const sha512 = (file) =>
  `sha512-${createHash('sha512').update(fs.readFileSync(file)).digest('base64')}`

/** Writes `files` (paths under package/) into a fresh folder and tars them as `name`. */
function tarball(name, files) {
  const dir = fs.mkdtempSync(path.join(tmp, 'tree-'))
  for (const [file, content] of Object.entries(files)) {
    const at = path.join(dir, 'package', file)
    fs.mkdirSync(path.dirname(at), { recursive: true })
    fs.writeFileSync(at, typeof content === 'string' ? content : JSON.stringify(content))
  }
  const out = path.join(tmp, name)
  // COPYFILE_DISABLE keeps macOS's tar from adding `._*` entries for extended attributes.
  execFileSync('tar', ['-czf', out, '-C', dir, 'package'], {
    env: { ...process.env, COPYFILE_DISABLE: '1' },
  })
  return out
}

const GOOD_FILES = {
  'package.json': {
    name: '@kenmoini/ui',
    version: VERSION,
    peerDependencies: Object.fromEntries(REQUIRED_PEERS.map((peer) => [peer, '*'])),
    exports: {
      '.': './src/index.ts',
      './css': { types: './styled-system/css/index.d.ts', default: './styled-system/css/index.js' },
    },
  },
  'README.md': '# readme',
  LICENSE: 'MIT',
  'src/index.ts': 'export {}',
  'styled-system/css/index.js': 'export {}',
  'styled-system/css/index.d.ts': 'export {}',
  'dist/panda/lib.json': { name: '@kenmoini/ui', version: VERSION },
  'dist/panda/preset.mjs': 'export default {}',
  'dist/panda/buildinfo.json': {},
}

before(() => {
  tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'release-check-'))
  good = tarball('good.tgz', GOOD_FILES)
  bad = tarball('bad.tgz', { ...GOOD_FILES, 'src/x.test.ts': 'test' })
})

after(() => {
  fs.rmSync(tmp, { recursive: true, force: true })
})

test('no command, an unknown command or a wrong argument count prints the usage and exits 1', () => {
  for (const args of [
    [],
    ['nope'],
    ['tag'],
    ['tag', 'v1.0.0', 'extra'],
    ['tarball'],
    ['integrity'],
    ['dist-tag'],
    ['npm-stage'],
    ['npm-stage', '11.15.0', 'extra'],
    ['state', '{}'],
    ['earlier-artifact'],
    ['earlier-artifact', '-', 'extra'],
    ['repack', 'a.tgz'],
    ['earlier-sends'],
    ['earlier-sends', 'true'],
    ['earlier-sends', 'maybe', 'jobs.json'],
    ['repack', 'a.tgz', 'b.tgz', 'c.tgz'],
    ['pack-check', 'extra'],
  ]) {
    const result = run(args)
    assert.equal(result.status, 1, args.join(' '))
    assert.match(result.stderr, /^Usage:/, args.join(' '))
    assert.equal(result.stdout, '', args.join(' '))
  }
})

test('tarball passes a good tarball and lists the problems of a bad one', () => {
  const ok = run(['tarball', good])
  assert.equal(ok.status, 0, ok.stderr)
  assert.match(ok.stdout, new RegExp(`: @kenmoini/ui@${VERSION.replace(/\./g, '\\.')}, 9 files, `))
  assert.match(ok.stdout, /no problems\n$/)

  const broken = run(['tarball', bad])
  assert.equal(broken.status, 1)
  assert.match(broken.stderr, /1 problem\(s\):\n {2}- a test file: package\/src\/x\.test\.ts\n$/)

  const nowhere = run(['tarball', path.join(tmp, 'no-such.tgz')])
  assert.equal(nowhere.status, 1)
  assert.notEqual(nowhere.stderr, '')
})

test("tag prints the version when the tag names packages/ui's version, and exits 1 otherwise", () => {
  const ok = run(['tag', `v${VERSION}`])
  assert.equal(ok.status, 0, ok.stderr)
  assert.equal(ok.stdout, `${VERSION}\n`)

  const other = run(['tag', 'v99.99.99'])
  assert.equal(other.status, 1)
  assert.equal(other.stdout, '')
  assert.match(
    other.stderr,
    new RegExp(`names 99\\.99\\.99, but packages/ui/package\\.json is version ${VERSION}`),
  )

  const untagged = run(['tag', VERSION])
  assert.equal(untagged.status, 1)
  assert.match(untagged.stderr, /is not a release tag/)
})

test('dist-tag prints latest or next, and exits 1 for a non-version', () => {
  assert.equal(run(['dist-tag', '0.1.0']).stdout, 'latest\n')
  assert.equal(run(['dist-tag', '1.0.0-rc.1']).stdout, 'next\n')
  const wrong = run(['dist-tag', '1.2'])
  assert.equal(wrong.status, 1)
  assert.match(wrong.stderr, /not a version/)
})

test('npm-stage prints an npm version that can stage, and exits 1 for an older one', () => {
  const ok = run(['npm-stage', '11.15.0'])
  assert.equal(ok.status, 0, ok.stderr)
  assert.equal(ok.stdout, '11.15.0\n')

  const old = run(['npm-stage', '11.12.1'])
  assert.equal(old.status, 1)
  assert.equal(old.stdout, '')
  assert.match(
    old.stderr,
    /npm 11\.12\.1 cannot stage: npm stage publish needs npm 11\.15\.0 or later/,
  )

  const wrong = run(['npm-stage', 'eleven'])
  assert.equal(wrong.status, 1)
  assert.match(wrong.stderr, /not a version/)
})

test('integrity prints sha512- and the base64 SHA-512 of the file', () => {
  const file = path.join(tmp, 'abc.bin')
  fs.writeFileSync(file, 'abc')
  // FIPS 180-2's SHA-512 test vector for "abc", converted from hex to base64.
  const abc = Buffer.from(
    'ddaf35a193617abacc417349ae20413112e6fa4e89a97ea20a9eeee64b55d39a' +
      '2192992a274fc1a836ba3c23a3feebbd454d4423643ce80e2a9ac94fa54ca49f',
    'hex',
  ).toString('base64')
  const result = run(['integrity', file])
  assert.equal(result.status, 0, result.stderr)
  assert.equal(result.stdout, `sha512-${abc}\n`)
})

test('state reads the answer from its argument or from stdin', () => {
  const e404 = JSON.stringify({ error: { code: 'E404', summary: 'No match found for version' } })
  const live = (integrity) =>
    JSON.stringify({ name: '@kenmoini/ui', version: VERSION, dist: { integrity } })
  const cases = [
    [e404, 'absent'],
    [live(sha512(good)), 'same'],
    [live(sha512(bad)), 'different'],
  ]
  for (const [answer, state] of cases) {
    const byArgument = run(['state', answer, good])
    assert.equal(byArgument.status, 0, byArgument.stderr)
    assert.equal(byArgument.stdout, `${state}\n`)
    const byStdin = run(['state', '-', good], { input: answer })
    assert.equal(byStdin.status, 0, byStdin.stderr)
    assert.equal(byStdin.stdout, `${state}\n`)
  }
})

test('state exits 1 on an empty answer, an error other than E404 or a live version without a hash, by argument or stdin', () => {
  const refused = JSON.stringify({ error: { code: 'ECONNREFUSED', summary: 'connect refused' } })
  const noHash = JSON.stringify({ name: '@kenmoini/ui', version: VERSION, dist: { shasum: 'x' } })
  // The tarball's own name and version, read from it, are what the answer must be for.
  const asked = `@kenmoini/ui@${VERSION}`.replace(/[.]/g, '\\.')
  const otherVersion = JSON.stringify({
    name: '@kenmoini/ui',
    version: '99.0.0',
    dist: { integrity: sha512(good) },
  })
  const otherName = JSON.stringify({
    name: 'is-number',
    version: VERSION,
    dist: { integrity: sha512(good) },
  })
  const distOnly = JSON.stringify({ integrity: sha512(good), tarball: 'x' })
  for (const [answer, message] of [
    ['', /the registry's answer is empty/],
    [' \n', /the registry's answer is empty/],
    [refused, /ECONNREFUSED: connect refused/],
    [noHash, /carries no sha512 integrity \(dist\.integrity\), so it cannot be proved/],
    [otherVersion, new RegExp(`is for @kenmoini/ui@99\\.0\\.0, but ${asked} was asked for`)],
    [otherName, new RegExp(`is for is-number@[^,]+, but ${asked} was asked for`)],
    [distOnly, new RegExp(`is for \\(no name\\)@\\(no version\\), but ${asked} was asked for`)],
  ]) {
    for (const result of [
      run(['state', answer, good]),
      run(['state', '-', good], { input: answer }),
    ]) {
      assert.equal(result.status, 1, JSON.stringify(answer))
      assert.equal(result.stdout, '')
      assert.match(result.stderr, message)
    }
  }
})

test("earlier-artifact prints the id of the run's tarball artifact, none, or exits 1", () => {
  const list = (artifacts, total = artifacts.length) =>
    JSON.stringify({ total_count: total, artifacts })
  const one = list([{ id: 4242, name: 'tarball', expired: false }])
  for (const [answer, out] of [
    [list([]), 'none'],
    [one, '4242'],
  ]) {
    for (const result of [
      run(['earlier-artifact', answer]),
      run(['earlier-artifact', '-'], { input: answer }),
    ]) {
      assert.equal(result.status, 0, result.stderr)
      assert.equal(result.stdout, `${out}\n`)
    }
  }
  for (const [answer, message] of [
    ['', /the artifact list is empty/],
    ['{"message":"Bad credentials"}', /not an artifact list/],
    [list([], 3), /lists 0 of 3 artifacts/],
  ]) {
    const result = run(['earlier-artifact', '-'], { input: answer })
    assert.equal(result.status, 1, JSON.stringify(answer))
    assert.equal(result.stdout, '')
    assert.match(result.stderr, message)
  }
})

test('repack prints same for equal bytes, and exits 1 naming both integrities when they differ', () => {
  const copy = path.join(tmp, 'good-copy.tgz')
  fs.copyFileSync(good, copy)
  const same = run(['repack', copy, good])
  assert.equal(same.status, 0, same.stderr)
  assert.equal(same.stdout, 'same\n')

  const different = run(['repack', good, bad])
  assert.equal(different.status, 1)
  assert.equal(different.stdout, '')
  assert.ok(different.stderr.includes(sha512(good)), different.stderr)
  assert.ok(different.stderr.includes(sha512(bad)), different.stderr)
  assert.match(different.stderr, /an earlier attempt of this run uploaded/)
  assert.match(different.stderr, /may already have sent/)
  assert.match(different.stderr, /docs\/releasing\.md/)

  const nowhere = run(['repack', path.join(tmp, 'no-such.tgz'), good])
  assert.equal(nowhere.status, 1)
  assert.notEqual(nowhere.stderr, '')
})

test('earlier-sends prints none, notes a dry run, or refuses a release after an earlier send', () => {
  const jobs = (github, npm) =>
    JSON.stringify({
      total_count: 3,
      jobs: [
        { id: 1, name: 'pack', status: 'completed', conclusion: 'success' },
        { id: 2, name: 'publish-github', status: 'completed', conclusion: github },
        { id: 3, name: 'stage-npm', status: 'completed', conclusion: npm },
      ],
    })
  const file = (name, text) => {
    const at = path.join(tmp, name)
    fs.writeFileSync(at, text)
    return at
  }
  const nothing = file('jobs-nothing.json', jobs('failure', 'skipped'))
  const sent = file('jobs-sent.json', jobs('success', 'failure'))

  const none = run(['earlier-sends', 'true', nothing])
  assert.equal(none.status, 0, none.stderr)
  assert.equal(none.stdout, 'none\n')

  const refused = run(['earlier-sends', 'true', sent, nothing])
  assert.equal(refused.status, 1)
  assert.equal(refused.stdout, '')
  assert.match(refused.stderr, /attempt 1's publish-github succeeded/)
  assert.match(refused.stderr, /uploads and sends nothing/)
  assert.match(refused.stderr, /docs\/releasing\.md/)

  const dry = run(['earlier-sends', 'false', sent])
  assert.equal(dry.status, 0, dry.stderr)
  assert.match(
    dry.stdout,
    /^dry run: attempt 1's publish-github succeeded, and a dry run sends nothing\n$/,
  )

  const broken = run(['earlier-sends', 'true', file('jobs-broken.json', '{"message":"Not Found"}')])
  assert.equal(broken.status, 1)
  assert.match(broken.stderr, /not a job list/)
})

test('earlier-sends names a sending job that never completed as such, not as a success', () => {
  const unfinished = path.join(tmp, 'jobs-unfinished.json')
  fs.writeFileSync(
    unfinished,
    JSON.stringify({
      total_count: 2,
      jobs: [
        { id: 2, name: 'publish-github', status: 'completed', conclusion: 'success' },
        { id: 3, name: 'stage-npm', status: 'in_progress', conclusion: null },
      ],
    }),
  )
  const refused = run(['earlier-sends', 'true', unfinished])
  assert.equal(refused.status, 1)
  assert.equal(refused.stdout, '')
  assert.match(
    refused.stderr,
    /^attempt 1's publish-github succeeded, attempt 1's stage-npm did not complete \(status: in_progress\), so a registry may hold an earlier attempt's tarball/,
  )

  const dry = run(['earlier-sends', 'false', unfinished])
  assert.equal(dry.status, 0, dry.stderr)
  assert.equal(
    dry.stdout,
    "dry run: attempt 1's publish-github succeeded, attempt 1's stage-npm did not complete (status: in_progress), and a dry run sends nothing\n",
  )
})

test('packedTarball finds the one tarball a pack wrote, and refuses none or two', () => {
  const dir = fs.mkdtempSync(path.join(tmp, 'packed-'))
  assert.throws(() => packedTarball(dir), /expected one tarball in .*, found 0/)
  fs.writeFileSync(path.join(dir, 'kenmoini-ui-0.1.0.tgz'), '')
  fs.writeFileSync(path.join(dir, 'notes.txt'), '')
  assert.equal(packedTarball(dir), path.join(dir, 'kenmoini-ui-0.1.0.tgz'))
  fs.writeFileSync(path.join(dir, 'other.tgz'), '')
  assert.throws(() => packedTarball(dir), /found 2/)
})

test('the CLI runs when reached through a symlinked path', () => {
  const link = path.join(tmp, 'repo-link')
  fs.symlinkSync(REPO, link, 'dir')
  const cli = path.join(link, 'scripts/release/check.mjs')

  const wrong = run(['tag', 'v99.99.99'], { cli })
  assert.equal(wrong.status, 1)
  assert.match(wrong.stderr, /packages\/ui\/package\.json is version/)

  const right = run(['tag', `v${VERSION}`], { cli })
  assert.equal(right.status, 0, right.stderr)
  assert.equal(right.stdout, `${VERSION}\n`)
})
