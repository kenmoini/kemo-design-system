// Whether a module is the one node was asked to run, so a script's CLI runs when it is run and not
// when it is imported (by its tests, by another script, by `node -e`). A guard that wrongly answers
// no is the dangerous one: the CLI does nothing and exits 0, and a release check passes having
// checked nothing.
import fs from 'node:fs'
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
 * checkout or a symlinked folder such as macOS's /tmp, a plain comparison would answer no. For an
 * .mjs module the path node was given is the file itself: node's main-module lookup adds only
 * `.js`, `.json` and `.node` to a path without an extension, so it never reaches an .mjs file that
 * way (it fails with "Cannot find module" instead). A path that names nothing, or another file,
 * means node ran something else, which imported this module.
 * @param {string} modulePath
 * @param {string | undefined} argv1
 */
export function runsAsMain(modulePath, argv1) {
  if (!argv1) return false
  try {
    return fs.realpathSync(argv1) === fs.realpathSync(modulePath)
  } catch (err) {
    if (err.code === 'ENOENT' || err.code === 'ENOTDIR') return false
    throw err
  }
}
