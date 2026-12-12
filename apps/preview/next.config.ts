import type { NextConfig } from 'next'
import path from 'node:path'

// Two builds share the route code. Unset, the build is the standalone Node server. NEXT_OUTPUT=export
// writes a static site to apps/preview/out for GitHub Pages; NEXT_PUBLIC_BASE_PATH is the sub-path it
// is served under (Next reads it here for basePath, and src/lib/base-path.ts for plain asset paths).
const outputMode = process.env.NEXT_OUTPUT ?? 'standalone'
if (outputMode !== 'standalone' && outputMode !== 'export') {
  throw new Error(`NEXT_OUTPUT must be "standalone" or "export", got "${outputMode}"`)
}

const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? ''
if (basePath !== '' && (!basePath.startsWith('/') || basePath.endsWith('/'))) {
  throw new Error(
    `NEXT_PUBLIC_BASE_PATH must be empty or start with "/" and not end with "/", got "${basePath}"`,
  )
}

const nextConfig: NextConfig = {
  transpilePackages: ['@kenmoini/ui'],
  output: outputMode,
  // GitHub Pages serves a folder's index.html, so the export writes every page as x/index.html.
  ...(outputMode === 'export' ? { trailingSlash: true } : {}),
  basePath,
  // Next compiles this file to CommonJS, so __dirname is defined. Tracing from the monorepo root
  // puts the standalone server at .next/standalone/apps/preview/server.js.
  outputFileTracingRoot: path.join(__dirname, '../..'),
}

export default nextConfig
