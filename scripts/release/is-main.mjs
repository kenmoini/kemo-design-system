// Whether a module is the one node was asked to run, so a script's CLI runs when it is run and not
// when it is imported (by its tests, by another script, by `node -e`). A guard that wrongly answers
// no is the dangerous one: the CLI does nothing and exits 0, and a release check passes having
// checked nothing.
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

/**
 * Whether the module whose `import.meta` this is was node's entry point. Node 24.2 and 22.18 say
 * so themselves in `import.meta.main`; an older node is answered from the paths (`runsAsMain`).
 * @param {{ url: string, main?: boolean }} meta the caller's `import.meta`
 * @param {string | undefined} [argv1] the path node was given, `process.argv[1]`
 */
export function isMain(meta, argv1 = process.argv[1]) {
  if (typeof meta.main === 'boolean') return meta.main
  return runsAsMain(fileURLToPath(meta.url), argv1)
}

/**
 * Whether `argv1`, the path node was given, names the module at `modulePath`. Node runs a main
 * module from its real path, so both sides are compared as real paths: through a symlinked
 * checkout or a symlinked folder such as macOS's /tmp, a plain comparison would answer no. Node
 * finds a main module given without its extension as CommonJS does (`.js`, `.json`, `.node`), so
 * the path with the module's own extension is tried too. A path that names nothing, or another
 * file, means node ran something else, which imported this module.
 * @param {string} modulePath
 * @param {string | undefined} argv1
 */
export function runsAsMain(modulePath, argv1) {
  if (!argv1) return false
  const self = fs.realpathSync(modulePath)
  for (const candidate of [argv1, `${argv1}${path.extname(modulePath)}`]) {
    let real
    try {
      real = fs.realpathSync(candidate)
    } catch (err) {
      if (err.code === 'ENOENT' || err.code === 'ENOTDIR') continue
      throw err
    }
    // A folder is not what node runs: it looks for the file beside it first.
    if (fs.statSync(real).isFile()) return real === self
  }
  return false
}
