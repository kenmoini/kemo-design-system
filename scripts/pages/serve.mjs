// A small static server that answers the way GitHub Pages does, for the export in apps/preview/out:
// everything lives under a base path, a folder is served through its index.html, `/page` finds
// `page.html`, and what is missing is answered with 404.html. It has no dependencies.
//
//   node scripts/pages/serve.mjs <root> --base /kemo-design-system --port 3101
import fs from 'node:fs'
import http from 'node:http'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.txt': 'text/plain; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.woff2': 'font/woff2',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
}

const stat = (file) => {
  try {
    return fs.statSync(file)
  } catch {
    return null
  }
}

const isFile = (file) => stat(file)?.isFile() ?? false

/**
 * Builds the server without listening, so a caller picks the port. `basePath` is the URL prefix the
 * site is published under, such as `/kemo-design-system`.
 * @param {{ root: string, basePath: string }} options
 * @returns {http.Server}
 */
export function createPagesServer({ root, basePath }) {
  const rootDir = path.resolve(root)
  const base = basePath.replace(/\/+$/, '')

  const plainNotFound = (req, res) => {
    res.writeHead(404, { 'content-type': TYPES['.txt'] })
    res.end(req.method === 'HEAD' ? undefined : 'Not found')
  }

  // A file can vanish between the lookup and here (a rebuild replaces the folder while the server
  // runs): answer 404 when it is gone before the headers go out, and cut the response off when it
  // goes after, rather than crash.
  const send = (req, res, status, file, headers = {}) => {
    const info = stat(file)
    if (!info?.isFile()) return status === 404 ? plainNotFound(req, res) : notFound(req, res)
    const type = TYPES[path.extname(file).toLowerCase()] ?? 'application/octet-stream'
    res.writeHead(status, { 'content-type': type, 'content-length': info.size, ...headers })
    if (req.method === 'HEAD') return res.end()
    const stream = fs.createReadStream(file)
    stream.on('error', () => res.destroy())
    stream.pipe(res)
  }

  const notFound = (req, res) => {
    const file = path.join(rootDir, '404.html')
    if (isFile(file)) return send(req, res, 404, file)
    plainNotFound(req, res)
  }

  return http.createServer((req, res) => {
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      res.writeHead(405, { allow: 'GET, HEAD' })
      return res.end()
    }
    const rawUrl = req.url ?? '/'
    const queryAt = rawUrl.indexOf('?')
    const rawPath = queryAt === -1 ? rawUrl : rawUrl.slice(0, queryAt)
    const query = queryAt === -1 ? '' : rawUrl.slice(queryAt)

    // Decode once. Everything after this works on the decoded path and is checked against the root.
    let pathname
    try {
      pathname = decodeURIComponent(rawPath)
    } catch {
      return notFound(req, res)
    }
    if (pathname.includes('\0')) return notFound(req, res)
    if (pathname !== base && !pathname.startsWith(`${base}/`)) return notFound(req, res)

    const rest = pathname.slice(base.length)
    const target = path.resolve(rootDir, `.${rest}`)
    if (target !== rootDir && !target.startsWith(rootDir + path.sep)) return notFound(req, res)

    const info = stat(target)
    if (info?.isFile() && !rest.endsWith('/')) return send(req, res, 200, target)
    if (info?.isDirectory()) {
      if (!rest.endsWith('/')) {
        res.writeHead(301, { location: `${rawPath}/${query}` })
        return res.end()
      }
      const index = path.join(target, 'index.html')
      if (isFile(index)) return send(req, res, 200, index)
    } else if (!rest.endsWith('/') && isFile(`${target}.html`)) {
      return send(req, res, 200, `${target}.html`)
    }
    return notFound(req, res)
  })
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2)
  const option = (name, fallback) => {
    const at = args.indexOf(name)
    return at === -1 ? fallback : args[at + 1]
  }
  const root = args.find((arg, at) => !arg.startsWith('--') && !args[at - 1]?.startsWith('--'))
  if (!root) {
    console.error('usage: node scripts/pages/serve.mjs <root> [--base /path] [--port 3101]')
    process.exit(1)
  }
  const base = option('--base', '')
  const port = Number(option('--port', '3101'))
  createPagesServer({ root, basePath: base }).listen(port, () => {
    console.log(`Serving ${path.resolve(root)} at http://localhost:${port}${base}/`)
  })
}
