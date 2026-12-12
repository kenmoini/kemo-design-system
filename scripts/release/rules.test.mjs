import assert from 'node:assert/strict'
import fs from 'node:fs'
import { test } from 'node:test'
import {
  REQUIRED_FILES,
  REQUIRED_PEERS,
  SENDING_JOBS,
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

// A packed file list as `tar -tzf` prints it, with every required file and two names that only look
// like tests (`testimonial.tsx`, `contest.ts`).
const GOOD = [
  'package/LICENSE',
  'package/README.md',
  'package/CHANGELOG.md',
  'package/package.json',
  'package/dist/panda/buildinfo.json',
  'package/dist/panda/lib.json',
  'package/dist/panda/preset.mjs',
  'package/src/index.ts',
  'package/src/components/marketing/testimonial.tsx',
  'package/src/lib/contest.ts',
  'package/src/pages/about/about-page.tsx',
  'package/styled-system/css/index.d.ts',
  'package/styled-system/css/index.js',
  'package/styled-system/types/index.d.ts',
]

const MANIFEST = {
  name: '@kenmoini/ui',
  version: '0.1.0',
  scripts: { lib: 'panda codegen && panda lib' },
  dependencies: { 'react-hook-form': '^7.91.0' },
  devDependencies: { vitest: '^5.1.0' },
  peerDependencies: {
    '@pandacss/dev': '^2.5.0',
    '@pandacss/preset-base': '^2.5.0',
    '@pandacss/preset-panda': '^2.5.0',
    react: '>=19',
    'react-dom': '>=19',
  },
  exports: {
    '.': './src/index.ts',
    './panda/*': './dist/panda/*',
    './css': { types: './styled-system/css/index.d.ts', default: './styled-system/css/index.js' },
    './css/*': { types: './styled-system/css/*.d.ts', default: './styled-system/css/*.js' },
    './types': { types: './styled-system/types/index.d.ts' },
  },
}

// `files` as `panda lib` writes them: relative to dist/, the folder above the manifest.
const LIB = {
  name: '@kenmoini/ui',
  version: '0.1.0',
  files: ['../src/index.ts', '../src/pages/about/about-page.tsx'],
}

test('a clean tarball has no problems', () => {
  assert.deepEqual(tarballProblems(GOOD, MANIFEST, LIB), [])
})

test('every test file and fixture is caught and named by its kind', () => {
  const cases = [
    ['package/src/index.test.ts', /^a test file: package\/src\/index\.test\.ts$/],
    [
      'package/src/components/forms/text-field.test.tsx',
      /^a test file: package\/src\/components\/forms\/text-field\.test\.tsx$/,
    ],
    [
      'package/src/pages/about/test-content.tsx',
      /^a test fixture: package\/src\/pages\/about\/test-content\.tsx$/,
    ],
    [
      'package/src/pages/forum/test-data.ts',
      /^a test fixture: package\/src\/pages\/forum\/test-data\.ts$/,
    ],
    ['package/src/test/setup.ts', /^a test set-up file: package\/src\/test\/setup\.ts$/],
    [
      'package/src/public-exports.test.ts',
      /^a public-surface guard test: package\/src\/public-exports\.test\.ts$/,
    ],
    [
      'package/src/public-types.test.ts',
      /^a public-surface guard test: package\/src\/public-types\.test\.ts$/,
    ],
  ]
  for (const [file, message] of cases) {
    const problems = tarballProblems([...GOOD, file], MANIFEST, LIB)
    assert.equal(problems.length, 1, `${file}: ${problems.join('; ')}`)
    assert.match(problems[0], message)
  }
})

test('a directory entry is not a file (a tarball made by tar lists its folders)', () => {
  const folders = ['package/', 'package/src/', 'package/src/test/', 'package/src/pages/about/']
  assert.deepEqual(tarballProblems([...folders, ...GOOD], MANIFEST, LIB), [])
  assert.deepEqual(
    tarballProblems([...folders, ...GOOD, 'package/src/test/setup.ts'], MANIFEST, LIB),
    ['a test set-up file: package/src/test/setup.ts'],
  )
})

test('an entry outside package/ or with a .. segment is a problem', () => {
  assert.deepEqual(
    tarballProblems(
      [...GOOD, 'other/x.js', './package/y.js', 'package/../z.js', 'package/src/../../w.js'],
      MANIFEST,
      LIB,
    ),
    [
      'an entry outside package/: other/x.js',
      'an entry outside package/: ./package/y.js',
      'an entry with a .. segment: package/../z.js',
      'an entry with a .. segment: package/src/../../w.js',
    ],
  )
})

test('every export target without a wildcard must be in the tarball', () => {
  // A target the required list does not name is reported with the export that points at it.
  assert.deepEqual(
    tarballProblems(
      GOOD.filter((f) => f !== 'package/styled-system/css/index.d.ts'),
      MANIFEST,
      LIB,
    ),
    ['missing: package/styled-system/css/index.d.ts (exports["./css"]["types"])'],
  )
  assert.deepEqual(
    tarballProblems(
      GOOD.filter((f) => f !== 'package/styled-system/types/index.d.ts'),
      MANIFEST,
      LIB,
    ),
    ['missing: package/styled-system/types/index.d.ts (exports["./types"]["types"])'],
  )
  // A string export, and nested conditions.
  const manifest = {
    ...MANIFEST,
    exports: { './a': './src/a.ts', './b': { import: { types: './b.d.ts', default: './b.js' } } },
  }
  assert.deepEqual(tarballProblems(GOOD, manifest, LIB), [
    'missing: package/src/a.ts (exports["./a"])',
    'missing: package/b.d.ts (exports["./b"]["import"]["types"])',
    'missing: package/b.js (exports["./b"]["import"]["default"])',
  ])
  assert.deepEqual(tarballProblems(GOOD, { ...MANIFEST, exports: './lib.js' }, LIB), [
    'missing: package/lib.js (exports)',
  ])
  // Wildcard targets are skipped, and so is a null (blocked) subpath.
  assert.deepEqual(
    tarballProblems(GOOD, { ...MANIFEST, exports: { './x/*': './x/*.js', './y': null } }, LIB),
    [],
  )
})

test('every test file is reported, not only the first', () => {
  const problems = tarballProblems(
    [...GOOD, 'package/src/a.test.ts', 'package/src/b.test.tsx'],
    MANIFEST,
    LIB,
  )
  assert.deepEqual(problems, [
    'a test file: package/src/a.test.ts',
    'a test file: package/src/b.test.tsx',
  ])
})

test('each required file is required', () => {
  assert.deepEqual(REQUIRED_FILES, [
    'package/package.json',
    'package/README.md',
    'package/LICENSE',
    'package/src/index.ts',
    'package/styled-system/css/index.js',
    'package/dist/panda/lib.json',
    'package/dist/panda/preset.mjs',
    'package/dist/panda/buildinfo.json',
  ])
  for (const file of REQUIRED_FILES) {
    const problems = tarballProblems(
      GOOD.filter((f) => f !== file),
      MANIFEST,
      LIB,
    )
    // Some are export targets too (src/index.ts, styled-system/css/index.js): still one problem.
    assert.deepEqual(problems, [`missing: ${file}`])
  }
})

test('a wrong name in either manifest is a problem', () => {
  assert.deepEqual(tarballProblems(GOOD, { ...MANIFEST, name: '@kemo/ui' }, LIB), [
    'package.json names "@kemo/ui", not "@kenmoini/ui"',
  ])
  assert.deepEqual(tarballProblems(GOOD, MANIFEST, { ...LIB, name: '@kemo/ui' }), [
    'dist/panda/lib.json names "@kemo/ui", not "@kenmoini/ui"',
  ])
})

test('a missing manifest is reported as missing and as unnamed', () => {
  assert.deepEqual(
    tarballProblems(
      GOOD.filter((f) => f !== 'package/dist/panda/lib.json'),
      MANIFEST,
      null,
    ),
    [
      'missing: package/dist/panda/lib.json',
      'dist/panda/lib.json names undefined, not "@kenmoini/ui"',
    ],
  )
})

test('the two manifests must carry the same version', () => {
  assert.deepEqual(tarballProblems(GOOD, MANIFEST, { ...LIB, version: '0.0.0' }), [
    'package.json is version 0.1.0 but dist/panda/lib.json is 0.0.0',
  ])
})

test('a manifest without a version is a problem', () => {
  const unversioned = { ...MANIFEST }
  delete unversioned.version
  assert.deepEqual(tarballProblems(GOOD, unversioned, LIB), ['package.json has no version'])
  assert.deepEqual(tarballProblems(GOOD, MANIFEST, { name: LIB.name }), [
    'dist/panda/lib.json has no version',
  ])
  assert.deepEqual(tarballProblems(GOOD, { ...MANIFEST, version: '' }, { ...LIB, version: '' }), [
    'package.json has no version',
    'dist/panda/lib.json has no version',
  ])
})

test('every peer an app must install is declared', () => {
  assert.deepEqual(REQUIRED_PEERS, [
    'react',
    'react-dom',
    '@pandacss/dev',
    '@pandacss/preset-base',
    '@pandacss/preset-panda',
  ])
  for (const peer of REQUIRED_PEERS) {
    const peerDependencies = { ...MANIFEST.peerDependencies }
    delete peerDependencies[peer]
    assert.deepEqual(tarballProblems(GOOD, { ...MANIFEST, peerDependencies }, LIB), [
      `package.json does not declare the peer dependency ${peer}`,
    ])
  }
  // A dependency is not a peer: the app would get a second copy instead of its own.
  const { peerDependencies, ...noPeers } = MANIFEST
  assert.deepEqual(
    tarballProblems(GOOD, { ...noPeers, dependencies: peerDependencies }, LIB),
    REQUIRED_PEERS.map((peer) => `package.json does not declare the peer dependency ${peer}`),
  )
})

test('every file lib.json lists must be in the tarball', () => {
  const lib = (...files) => ({ ...LIB, files: [...LIB.files, ...files] })
  assert.deepEqual(tarballProblems(GOOD, MANIFEST, lib('../src/gone.tsx')), [
    'dist/panda/lib.json lists 1 file the tarball lacks: ../src/gone.tsx',
  ])
  assert.deepEqual(
    tarballProblems(
      GOOD,
      MANIFEST,
      lib(...['a', 'b', 'c', 'd', 'e', 'f'].map((n) => `../src/${n}.ts`)),
    ),
    [
      'dist/panda/lib.json lists 6 files the tarball lacks: ../src/a.ts, ../src/b.ts, ../src/c.ts, ../src/d.ts, ../src/e.ts and 1 more',
    ],
  )
  // A path that leaves the package is missing by definition.
  assert.deepEqual(tarballProblems(GOOD, MANIFEST, lib('../../outside.ts')), [
    'dist/panda/lib.json lists 1 file the tarball lacks: ../../outside.ts',
  ])
  // A manifest without `files` gives Panda nothing to fall back on, but nothing to miss either.
  assert.deepEqual(tarballProblems(GOOD, MANIFEST, { name: LIB.name, version: LIB.version }), [])
})

test('a workspace:, file:, link: or catalog: range in any dependency field is a problem', () => {
  for (const field of [
    'dependencies',
    'devDependencies',
    'peerDependencies',
    'optionalDependencies',
  ]) {
    for (const range of ['workspace:*', 'file:../x', 'link:../x', 'catalog:', 'catalog:react19']) {
      const manifest = { ...MANIFEST, [field]: { ...MANIFEST[field], '@kemo/x': range } }
      assert.deepEqual(tarballProblems(GOOD, manifest, LIB), [
        `package.json keeps a range only this workspace can resolve: ${field}["@kemo/x"] is "${range}"`,
      ])
    }
  }
  // A registry range that merely mentions a protocol word is fine.
  const fine = { ...MANIFEST, dependencies: { a: '^1.0.0', b: 'npm:@x/b@^2.0.0' } }
  assert.deepEqual(tarballProblems(GOOD, fine, LIB), [])
})

test('a scripts.prepack left in the packed manifest is a problem', () => {
  const manifest = { ...MANIFEST, scripts: { ...MANIFEST.scripts, prepack: 'panda lib' } }
  assert.deepEqual(tarballProblems(GOOD, manifest, LIB), [
    'package.json keeps scripts.prepack ("panda lib"): pnpm pack strips it, so this tarball was packed another way',
  ])
})

test('versionForTag reads a release tag and nothing else', () => {
  assert.equal(versionForTag('v0.1.0'), '0.1.0')
  assert.equal(versionForTag('v0.2.0-beta.1'), '0.2.0-beta.1')
  assert.equal(versionForTag('v1.2.3-rc.1'), '1.2.3-rc.1')
  assert.equal(versionForTag('v10.20.30'), '10.20.30')
  for (const tag of [
    '0.1.0',
    'vfoo',
    'v1.2',
    'v1.2.3.4',
    'v01.2.3',
    'v1.2.3-',
    'v1.2.3+build.1',
    'refs/tags/v1.2.3',
    ' v1.2.3',
    'V1.2.3',
    '',
  ]) {
    assert.equal(versionForTag(tag), null, tag)
  }
})

test('tagMatchesVersion compares the tag without its v to the version', () => {
  assert.equal(tagMatchesVersion('v0.1.0', '0.1.0'), true)
  assert.equal(tagMatchesVersion('v1.2.3-rc.1', '1.2.3-rc.1'), true)
  assert.equal(tagMatchesVersion('v0.1.0', '0.1.1'), false)
  assert.equal(tagMatchesVersion('v1.2.3-rc.1', '1.2.3'), false)
  assert.equal(tagMatchesVersion('0.1.0', '0.1.0'), false)
  assert.equal(tagMatchesVersion('vfoo', 'foo'), false)
  assert.equal(tagMatchesVersion('v1.2', '1.2'), false)
})

test('distTag is next for a pre-release and latest otherwise', () => {
  assert.equal(distTag('0.1.0'), 'latest')
  assert.equal(distTag('1.0.0'), 'latest')
  assert.equal(distTag('0.2.0-beta.1'), 'next')
  assert.equal(distTag('1.0.0-rc.0'), 'next')
  assert.throws(() => distTag('1.2'), /not a version/)
  assert.throws(() => distTag('v1.2.3'), /not a version/)
})

// The artifact registryState compares an answer with, and a live answer for it.
const OURS = { name: '@kenmoini/ui', version: '0.1.0' }
const liveAs = (integrity, identity = OURS) => ({ ...identity, integrity })

test('registryState compares the live integrity with the artifact', () => {
  const ours = 'sha512-AAAA'
  assert.equal(registryState(null, ours, OURS), 'absent')
  assert.equal(registryState(liveAs(ours), ours, OURS), 'same')
  assert.equal(registryState(liveAs('sha512-BBBB'), ours, OURS), 'different')
  // An integrity string may list several hashes. Same means every sha512 one is the artifact's.
  assert.equal(registryState(liveAs(`sha1-x ${ours}`), ours, OURS), 'same')
  assert.equal(registryState(liveAs(`${ours} sha1-x ${ours}`), ours, OURS), 'same')
  assert.equal(registryState(liveAs('sha512-BBBB sha1-x'), ours, OURS), 'different')
  assert.equal(registryState(liveAs(`sha512-BBBB ${ours}`), ours, OURS), 'different')
  assert.equal(registryState(liveAs(`${ours} sha512-BBBB`), ours, OURS), 'different')
  assert.throws(() => registryState(null, '', OURS), /artifact's integrity/)
})

test('registryState refuses an answer for another package or version, or one without them', () => {
  const ours = 'sha512-AAAA'
  for (const [identity, shown] of [
    [{ name: '@kenmoini/other', version: '0.1.0' }, '@kenmoini/other@0.1.0'],
    [{ name: '@kenmoini/ui', version: '0.1.1' }, '@kenmoini/ui@0.1.1'],
    [{ name: '@kenmoini/ui' }, '@kenmoini/ui@(no version)'],
    [{}, '(no name)@(no version)'],
  ]) {
    assert.throws(
      () => registryState(liveAs(ours, identity), ours, OURS),
      (err) =>
        err.message.startsWith(
          `the registry's answer is for ${shown}, but @kenmoini/ui@0.1.0 was asked for`,
        ),
      shown,
    )
  }
  // The artifact's own name and version are required.
  for (const artifact of [undefined, {}, { name: '@kenmoini/ui' }, { version: '0.1.0' }]) {
    assert.throws(
      () => registryState(liveAs(ours), ours, artifact),
      /the artifact's name and version are required/,
    )
  }
})

test('registryState refuses a live version without a sha512 integrity: its bytes cannot be compared', () => {
  const ours = 'sha512-AAAA'
  for (const live of [liveAs(undefined), liveAs(''), liveAs('  '), liveAs('sha1-x'), liveAs(42)]) {
    assert.throws(
      () => registryState(live, ours, OURS),
      /has this version, but its answer carries no sha512 integrity \(dist\.integrity\), so it cannot be proved to hold the artifact's bytes/,
      JSON.stringify(live),
    )
  }
})

test('npmCanStage is true from npm 11.15.0, the first npm with npm stage publish', () => {
  for (const version of ['11.15.0', '11.15.1', '11.19.1', '11.21.3', '12.0.0', '11.16.0-rc.0']) {
    assert.equal(npmCanStage(version), true, version)
  }
  for (const version of ['11.14.9', '11.3.0', '10.99.99', '11.15.0-pre.1', '9.0.0']) {
    assert.equal(npmCanStage(version), false, version)
  }
  for (const version of ['', 'v11.15.0', '11.15', 'eleven', undefined]) {
    assert.throws(() => npmCanStage(version), /not a version/, String(version))
  }
})

test('integrityOf is sha512- and the base64 SHA-512 of the bytes', () => {
  // FIPS 180-2's SHA-512 test vector for "abc", converted from hex to base64.
  const abc = Buffer.from(
    'ddaf35a193617abacc417349ae20413112e6fa4e89a97ea20a9eeee64b55d39a' +
      '2192992a274fc1a836ba3c23a3feebbd454d4423643ce80e2a9ac94fa54ca49f',
    'hex',
  ).toString('base64')
  assert.equal(integrityOf(Buffer.from('abc')), `sha512-${abc}`)
})

test('parseRegistryAnswer reads what npm view --json prints', () => {
  const integrity =
    'sha512-41Cifkg6e8TylSpdtTpeLVMqvSBEVzTttHvERD741+pnZ8ANv0004MRL43QKPDlK9cGvNp6NZWZUBlbGXYxxng=='
  // npm 11's E404 for a missing version or a missing package: absent.
  const e404 = (summary) =>
    JSON.stringify(
      { error: { code: 'E404', summary, detail: 'The requested resource …' } },
      null,
      2,
    )
  assert.equal(parseRegistryAnswer(e404('No match found for version 99.0.0')), null)
  assert.equal(
    parseRegistryAnswer(e404('Not Found - GET https://registry.npmjs.org/x - Not found')),
    null,
  )
  // The version's document, its dist object, or the dist.integrity field alone.
  const doc = {
    name: 'is-number',
    version: '7.0.0',
    dist: { integrity, shasum: 'x', tarball: 'y' },
  }
  // The document carries its name and version; the other two forms carry neither, so registryState
  // refuses them as live answers.
  assert.deepEqual(parseRegistryAnswer(JSON.stringify(doc, null, 2)), {
    integrity,
    name: 'is-number',
    version: '7.0.0',
  })
  assert.deepEqual(parseRegistryAnswer(JSON.stringify(doc.dist)), { integrity })
  assert.deepEqual(parseRegistryAnswer(JSON.stringify(integrity)), { integrity })
  // A version that is there without a hash stays a live entry (registryState refuses it).
  assert.deepEqual(parseRegistryAnswer(JSON.stringify({ name: 'x', dist: { shasum: 'x' } })), {
    integrity: undefined,
    name: 'x',
    version: undefined,
  })
})

// What GET /repos/{owner}/{repo}/actions/runs/{run_id}/artifacts?name=tarball answers.
const artifactList = (artifacts, total = artifacts.length) =>
  JSON.stringify({ total_count: total, artifacts })
const tarballArtifact = (more) => ({ id: 101, name: 'tarball', expired: false, ...more })

test('earlierArtifact finds the one live tarball artifact of a run, or none', () => {
  assert.equal(earlierArtifact(artifactList([])), null)
  assert.deepEqual(earlierArtifact(artifactList([tarballArtifact()])), { id: 101 })
  // Another name is not the release's artifact.
  assert.equal(
    earlierArtifact(artifactList([tarballArtifact({ name: 'playwright-report' })])),
    null,
  )
  assert.deepEqual(
    earlierArtifact(
      artifactList([tarballArtifact({ name: 'other', id: 7 }), tarballArtifact({ id: 9 })]),
    ),
    { id: 9 },
  )
})

test('earlierArtifact refuses an answer it cannot read as a whole list, so a failed lookup is never none', () => {
  for (const [answer, message] of [
    ['', /the artifact list is empty/],
    ['  \n', /the artifact list is empty/],
    ['Not Found', /not JSON/],
    ['[]', /not an artifact list/],
    ['{"message":"Not Found","status":"404"}', /not an artifact list/],
    [JSON.stringify({ total_count: 0 }), /not an artifact list/],
    [JSON.stringify({ artifacts: [] }), /not an artifact list/],
    [artifactList([], 1), /lists 0 of 1 artifacts/],
    [artifactList([tarballArtifact({ id: 'x' })]), /no numeric id/],
  ]) {
    assert.throws(() => earlierArtifact(answer), message, JSON.stringify(answer))
  }
})

test('earlierArtifact refuses an expired tarball or several: neither can be compared', () => {
  assert.throws(
    () => earlierArtifact(artifactList([tarballArtifact({ expired: true })])),
    /artifact 101 has expired, so this attempt's tarball cannot be compared with it/,
  )
  assert.throws(
    () => earlierArtifact(artifactList([tarballArtifact(), tarballArtifact({ id: 102 })])),
    /2 artifacts named tarball \(101, 102\)/,
  )
})

test("repackState compares a later attempt's pack with an earlier attempt's tarball", () => {
  assert.equal(repackState('sha512-AAAA', 'sha512-AAAA'), 'same')
  assert.equal(repackState('sha512-AAAA', 'sha512-BBBB'), 'different')
  for (const [earlier, packed] of [
    ['', 'sha512-AAAA'],
    ['sha512-AAAA', ''],
    [undefined, 'sha512-AAAA'],
  ]) {
    assert.throws(() => repackState(earlier, packed), /integrity is empty/)
  }
})

test('parseRegistryAnswer refuses an empty answer: npm printed nothing, so nothing was checked', () => {
  for (const empty of ['', '  \n', '\uFEFF', '\uFEFF \n', undefined, null]) {
    assert.throws(
      () => parseRegistryAnswer(empty),
      /the registry's answer is empty/,
      JSON.stringify(empty),
    )
  }
})

test('parseRegistryAnswer refuses any other error or answer instead of calling it absent', () => {
  const error = (code) => JSON.stringify({ error: { code, summary: `${code} summary` } })
  assert.throws(
    () => parseRegistryAnswer(error('ECONNREFUSED')),
    /ECONNREFUSED: ECONNREFUSED summary/,
  )
  assert.throws(() => parseRegistryAnswer(error('E401')), /E401/)
  assert.throws(() => parseRegistryAnswer(JSON.stringify({ error: {} })), /an error/)
  assert.throws(() => parseRegistryAnswer('npm error code E404'), /not JSON/)
  assert.throws(() => parseRegistryAnswer('[]'), /not a version/)
  assert.throws(() => parseRegistryAnswer('null'), /not a version/)
  assert.throws(() => parseRegistryAnswer('{"name":"x"}'), /not a version/)
})

// What GET /repos/{owner}/{repo}/actions/runs/{run_id}/attempts/{n}/jobs?per_page=100 answers.
const jobList = (jobs, total = jobs.length) => JSON.stringify({ total_count: total, jobs })
const job = (name, conclusion, status = 'completed') => ({ id: 1, name, status, conclusion })
const attempt = (sends = {}) =>
  jobList([
    job('verify', 'success'),
    job('pack', sends.pack ?? 'success'),
    job('publish-github', sends.github ?? 'skipped'),
    job('stage-npm', sends.npm ?? 'skipped'),
    job('release', 'skipped'),
  ])

test('earlierSends finds the sending jobs that succeeded in earlier attempts', () => {
  assert.deepEqual(earlierSends([attempt({ pack: 'failure' })], true), { sends: [], refuse: false })
  assert.deepEqual(earlierSends([attempt({ github: 'failure', npm: 'failure' })], true), {
    sends: [],
    refuse: false,
  })
  assert.deepEqual(earlierSends([attempt({ github: 'success', npm: 'failure' })], true), {
    sends: [{ attempt: 1, job: 'publish-github', outcome: 'succeeded' }],
    refuse: true,
  })
  assert.deepEqual(earlierSends([attempt({ github: 'failure', npm: 'success' })], true), {
    sends: [{ attempt: 1, job: 'stage-npm', outcome: 'succeeded' }],
    refuse: true,
  })
  // Attempt 1 sent, attempt 2's pack failed: attempt 3 still finds attempt 1's send.
  assert.deepEqual(
    earlierSends(
      [attempt({ github: 'success', npm: 'success' }), attempt({ pack: 'failure' })],
      true,
    ),
    {
      sends: [
        { attempt: 1, job: 'publish-github', outcome: 'succeeded' },
        { attempt: 1, job: 'stage-npm', outcome: 'succeeded' },
      ],
      refuse: true,
    },
  )
  // A sending job that never completed cannot be told apart from one that sent; its outcome says
  // so instead of calling it a success.
  assert.deepEqual(earlierSends([jobList([job('stage-npm', null, 'in_progress')])], true), {
    sends: [{ attempt: 1, job: 'stage-npm', outcome: 'did not complete (status: in_progress)' }],
    refuse: true,
  })
  assert.deepEqual(
    earlierSends([jobList([{ id: 1, name: 'publish-github', conclusion: null }])], true),
    {
      sends: [{ attempt: 1, job: 'publish-github', outcome: 'did not complete (status: none)' }],
      refuse: true,
    },
  )
})

test('earlierSends never refuses a dry run: a manual run sends nothing', () => {
  assert.deepEqual(earlierSends([attempt({ github: 'success', npm: 'success' })], false), {
    sends: [
      { attempt: 1, job: 'publish-github', outcome: 'succeeded' },
      { attempt: 1, job: 'stage-npm', outcome: 'succeeded' },
    ],
    refuse: false,
  })
  for (const release of ['true', 1, undefined]) {
    assert.throws(() => earlierSends([attempt()], release), /release must be true or false/)
  }
})

test('earlierSends matches the sending jobs by exact name', () => {
  for (const name of ['Publish-github', 'publish-github (x)', 'stage-npm ', 'stage']) {
    assert.deepEqual(earlierSends([jobList([job(name, 'success')])], true), {
      sends: [],
      refuse: false,
    })
  }
})

test('earlierSends refuses an answer it cannot read whole, so a failed lookup never reads as nothing sent', () => {
  for (const [answers, message] of [
    [[], /no earlier attempt's job list/],
    [[''], /attempt 1's job list is empty/],
    [['Not Found'], /attempt 1's job list is not JSON/],
    [['{"message":"Not Found"}'], /attempt 1's answer is not a job list/],
    [[JSON.stringify({ jobs: [] })], /attempt 1's answer is not a job list/],
    [
      [attempt(), jobList([job('verify', 'success')], 120)],
      /attempt 2's answer lists 1 of 120 jobs/,
    ],
    [
      [jobList([{ id: 1, conclusion: 'success', status: 'completed' }])],
      /attempt 1 lists a job without a name/,
    ],
  ]) {
    assert.throws(() => earlierSends(answers, true), message, JSON.stringify(answers))
  }
})

test("the sending jobs' names are the names release.yml gives its publishing jobs", () => {
  // A job's `name:` is what the jobs API answers with; a renamed job would leave the guard blind.
  const workflow = fs.readFileSync(
    new URL('../../.github/workflows/release.yml', import.meta.url),
    'utf8',
  )
  const lines = workflow.split('\n')
  const jobsAt = lines.indexOf('jobs:')
  assert.notEqual(jobsAt, -1)
  const names = new Map()
  let current = null
  for (const line of lines.slice(jobsAt + 1)) {
    const id = /^ {2}([a-z][\w-]*):\s*$/.exec(line)
    if (id) current = id[1]
    const name = /^ {4}name: (.+)$/.exec(line)
    if (current && name) names.set(current, name[1].trim())
  }
  for (const sending of SENDING_JOBS) {
    assert.equal(
      names.get(sending),
      sending,
      `release.yml's ${sending} job must be named ${sending}`,
    )
  }
  assert.deepEqual(SENDING_JOBS, ['publish-github', 'stage-npm'])
})
