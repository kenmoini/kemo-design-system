import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { after, before, test } from 'node:test'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { isMain, runsAsMain } from './is-main.mjs'

const HERE = path.dirname(fileURLToPath(import.meta.url))
const REPO = path.resolve(HERE, '../..')
// Each script with arguments that make its main() print something and exit 1 without a network.
const SCRIPTS = [
  { name: 'check.mjs', args: ['tag', 'v99.99.99'], says: /packages\/ui\/package\.json is version/ },
  { name: 'consumer-check.mjs', args: ['--nope'], says: /^Usage:/ },
]

let tmp

before(() => {
  tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'is-main-test-'))
})

after(() => {
  fs.rmSync(tmp, { recursive: true, force: true })
})

const node = (args) => spawnSync(process.execPath, args, { encoding: 'utf8', cwd: tmp })

test('import.meta.main decides when node provides it', () => {
  const url = pathToFileURL(path.join(tmp, 'nowhere.mjs')).href
  assert.equal(isMain({ main: true, url }, undefined), true)
  assert.equal(isMain({ main: false, url }, path.join(tmp, 'nowhere.mjs')), false)
})

test('without import.meta.main, the real paths decide', () => {
  const real = path.join(tmp, 'real')
  fs.mkdirSync(real)
  const module = path.join(real, 'script.mjs')
  const other = path.join(real, 'other.mjs')
  fs.writeFileSync(module, '')
  fs.writeFileSync(other, '')
  const link = path.join(tmp, 'link')
  fs.symlinkSync(real, link, 'dir')
  const url = pathToFileURL(module).href

  assert.equal(isMain({ url }, module), true)
  assert.equal(runsAsMain(module, module), true)
  // Through a symlinked folder (a symlinked checkout, macOS's /tmp).
  assert.equal(runsAsMain(module, path.join(link, 'script.mjs')), true)
  assert.equal(runsAsMain(path.join(link, 'script.mjs'), module), true)
  // Without the extension, as a CommonJS main module would be found, even beside a folder of
  // that name (node looks for the file first).
  assert.equal(runsAsMain(module, path.join(real, 'script')), true)
  fs.mkdirSync(path.join(real, 'script'))
  assert.equal(runsAsMain(module, path.join(real, 'script')), true)
  // Imported: node ran another file, or no file at all (`node -e`, the REPL).
  assert.equal(runsAsMain(module, other), false)
  assert.equal(runsAsMain(module, path.join(real, 'other')), false)
  assert.equal(runsAsMain(module, path.join(real, 'missing.mjs')), false)
  assert.equal(runsAsMain(module, undefined), false)
  assert.equal(isMain({ url }, undefined), false)
})

for (const { name, args, says } of SCRIPTS) {
  const file = path.join(HERE, name)

  test(`${name} runs its CLI by its path and through a symlinked path`, () => {
    const direct = node([file, ...args])
    assert.equal(direct.status, 1, direct.stderr)
    assert.match(direct.stderr, says)

    const link = path.join(tmp, `repo-link-${name}`)
    fs.symlinkSync(REPO, link, 'dir')
    const linked = node([path.join(link, 'scripts/release', name), ...args])
    assert.equal(linked.status, 1, linked.stderr)
    assert.match(linked.stderr, says)
  })

  test(`${name} without its extension fails loudly instead of passing silently`, () => {
    const bare = node([file.replace(/\.mjs$/, ''), ...args])
    assert.equal(bare.status, 1)
    assert.equal(bare.stdout, '')
    assert.match(bare.stderr, /Cannot find module/)
  })

  test(`importing ${name} neither runs its CLI nor throws`, () => {
    const url = pathToFileURL(file).href
    const evaluated = node(['--input-type=module', '-e', `await import(${JSON.stringify(url)})`])
    assert.equal(evaluated.status, 0, evaluated.stderr)
    assert.equal(evaluated.stdout + evaluated.stderr, '')

    const importer = path.join(tmp, `imports-${name}`)
    fs.writeFileSync(importer, `import ${JSON.stringify(url)}\n`)
    const imported = node([importer, ...args])
    assert.equal(imported.status, 0, imported.stderr)
    assert.equal(imported.stdout + imported.stderr, '')
  })
}
