import assert from 'node:assert/strict'
import fs from 'node:fs'
import { connect } from 'node:net'
import os from 'node:os'
import path from 'node:path'
import { after, before, test } from 'node:test'
import { createPagesServer } from './serve.mjs'

let tmp
let server
let origin

const get = (url, init) => fetch(origin + url, { redirect: 'manual', ...init })

before(async () => {
  // `secret.txt` sits next to the root, so a path that climbs out of it has something to find.
  tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'pages-serve-'))
  const root = path.join(tmp, 'root')
  fs.mkdirSync(path.join(root, 'dashboard'), { recursive: true })
  fs.mkdirSync(path.join(root, 'reference'))
  fs.writeFileSync(path.join(tmp, 'secret.txt'), 'the-secret-file-content')
  fs.writeFileSync(path.join(root, 'index.html'), '<p>home</p>')
  fs.writeFileSync(path.join(root, '404.html'), '<p>missing</p>')
  fs.writeFileSync(path.join(root, 'dashboard', 'index.html'), '<p>dashboard</p>')
  fs.writeFileSync(path.join(root, 'about.html'), '<p>about</p>')
  fs.writeFileSync(path.join(root, 'a.txt'), 'plain')
  fs.writeFileSync(path.join(root, 'reference', 'x.svg'), '<svg/>')
  server = createPagesServer({ root, basePath: '/site' })
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
  origin = `http://127.0.0.1:${server.address().port}`
})

after(async () => {
  await new Promise((resolve) => server.close(resolve))
  fs.rmSync(tmp, { recursive: true, force: true })
})

test('a file that exists is served with its content type', async () => {
  const txt = await get('/site/a.txt')
  assert.equal(txt.status, 200)
  assert.match(txt.headers.get('content-type'), /^text\/plain/)
  assert.equal(await txt.text(), 'plain')
  const svg = await get('/site/reference/x.svg')
  assert.equal(svg.status, 200)
  assert.match(svg.headers.get('content-type'), /^image\/svg\+xml/)
})

test('a path ending in / serves its index.html', async () => {
  const home = await get('/site/')
  assert.equal(home.status, 200)
  assert.match(home.headers.get('content-type'), /^text\/html/)
  assert.equal(await home.text(), '<p>home</p>')
  assert.equal(await (await get('/site/dashboard/')).text(), '<p>dashboard</p>')
})

test('{path}.html is served for a path without an extension', async () => {
  const res = await get('/site/about')
  assert.equal(res.status, 200)
  assert.equal(await res.text(), '<p>about</p>')
})

test('a folder without a trailing slash redirects to it, keeping the query', async () => {
  assert.equal((await get('/site')).status, 301)
  assert.equal((await get('/site')).headers.get('location'), '/site/')
  const res = await get('/site/dashboard?x=1')
  assert.equal(res.status, 301)
  assert.equal(res.headers.get('location'), '/site/dashboard/?x=1')
})

test('a path outside the base path is a 404 with 404.html', async () => {
  const res = await get('/dashboard/')
  assert.equal(res.status, 404)
  assert.equal(await res.text(), '<p>missing</p>')
  assert.equal((await get('/sitemap')).status, 404)
})

test('an unknown path is a 404 with 404.html', async () => {
  const res = await get('/site/nope/')
  assert.equal(res.status, 404)
  assert.match(res.headers.get('content-type'), /^text\/html/)
  assert.equal(await res.text(), '<p>missing</p>')
})

test('a path that leaves the root is a 404', async () => {
  assert.equal((await get('/site/%2e%2e/secret.txt')).status, 404)
  assert.equal((await get('/site/%2e%2e/secret')).status, 404)
  assert.equal((await get('/site/..%2fsecret.txt')).status, 404)
  // fetch normalises a literal `..`, so send the raw request line.
  const raw = await new Promise((resolve, reject) => {
    const socket = connect(server.address().port, '127.0.0.1', () =>
      socket.write('GET /site/../secret.txt HTTP/1.1\r\nHost: x\r\nConnection: close\r\n\r\n'),
    )
    let data = ''
    socket.on('data', (chunk) => (data += chunk))
    socket.on('end', () => resolve(data))
    socket.on('error', reject)
  })
  assert.match(raw, /^HTTP\/1\.1 404/)
  assert.ok(!raw.includes('the-secret-file-content'))
})

test('a malformed encoding or a NUL byte is a 404', async () => {
  assert.equal((await get('/site/%zz')).status, 404)
  assert.equal((await get('/site/%00')).status, 404)
})

test('a root without 404.html answers 404 in plain text', async () => {
  const bare = path.join(tmp, 'bare')
  fs.mkdirSync(bare)
  const other = createPagesServer({ root: bare, basePath: '/site' })
  await new Promise((resolve) => other.listen(0, '127.0.0.1', resolve))
  try {
    const res = await fetch(`http://127.0.0.1:${other.address().port}/site/nope/`)
    assert.equal(res.status, 404)
    assert.match(res.headers.get('content-type'), /^text\/plain/)
    assert.equal(await res.text(), 'Not found')
  } finally {
    await new Promise((resolve) => other.close(resolve))
  }
})

test('HEAD answers like GET without a body', async () => {
  const res = await get('/site/a.txt', { method: 'HEAD' })
  assert.equal(res.status, 200)
  assert.equal(await res.text(), '')
})

test('any other method is a 405', async () => {
  assert.equal((await get('/site/a.txt', { method: 'POST' })).status, 405)
})
