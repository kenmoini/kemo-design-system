import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

// `panda lib` writes what Panda extracted from each module. A host without `staticCss` gets CSS only
// for what this records, so every variant a shared wrapper can render must be recorded statically.
const MANIFEST = join(import.meta.dirname, '../dist/panda/buildinfo.json')

interface Manifest {
  strings: string[]
  atoms: { p: number; v: number | { n: number } | boolean | null; c?: number[] }[]
  recipes: Record<'base' | 'variants' | 'compounds', { cls: number }[]>
  modules: Record<string, { atoms?: number[]; recipes?: number[] }>
}

function load(): Manifest {
  if (!existsSync(MANIFEST)) {
    throw new Error(`${MANIFEST} is missing: run \`pnpm --filter @kemo/ui lib\` first.`)
  }
  return JSON.parse(readFileSync(MANIFEST, 'utf8')) as Manifest
}

/** The recipe classes (`button--size_sm`) and unconditional atoms (`colorPalette=red`) of one module. */
function recorded(manifest: Manifest, file: string): string[] {
  const { strings, atoms, recipes, modules } = manifest
  const entry = modules[file]
  if (!entry) throw new Error(`${file} is not in the manifest`)
  // A module's recipe indices count through the base, variant and compound lists in that order.
  const allRecipes = [...recipes.base, ...recipes.variants, ...recipes.compounds]
  const recipeClasses = (entry.recipes ?? []).map((i) => strings[allRecipes[i]!.cls]!)
  const atomNames = (entry.atoms ?? []).flatMap((i) => {
    const { p, v, c } = atoms[i]!
    return typeof v === 'number' && !c ? [`${strings[p]}=${strings[v]}`] : []
  })
  return [...recipeClasses, ...atomNames]
}

const EXPECTED: [file: string, names: string[]][] = [
  [
    'src/components/search-field/search-field.tsx',
    ['input--size_sm', 'input--size_lg', 'button--size_lg'],
  ],
  [
    'src/components/filter-chips/filter-chips.tsx',
    ['button--size_xs', 'button--size_sm', 'button--variant_solid', 'button--variant_outline'],
  ],
  [
    'src/components/user-avatar/user-avatar.tsx',
    ['xs', 'sm', 'md'].flatMap((s) => [`avatar__root--size_${s}`, `avatar__fallback--size_${s}`]),
  ],
  [
    'src/components/status-badge/status-badge.tsx',
    ['green', 'amber', 'red', 'gray'].map((p) => `colorPalette=${p}`),
  ],
  // Call sites of LinkButton and ActionButton, which the button recipe's `jsx` list tracks.
  [
    'src/pages/forum/forum-layout.tsx',
    ['button--variant_outline', 'button--variant_solid', 'button--size_sm'],
  ],
  ['src/pages/console/faq-page.tsx', ['button--variant_outline', 'button--size_md']],
  ['src/pages/console/blank-page.tsx', ['button--variant_solid', 'button--size_md']],
  ['src/pages/status/status-action.tsx', ['button--variant_solid', 'button--variant_plain']],
  ['src/pages/deployments/deployments-list-page.tsx', ['button--variant_solid', 'button--size_md']],
]

describe('the Panda manifest', () => {
  const manifest = load()

  it.each(EXPECTED)('records what %s can render', (file, names) => {
    expect(recorded(manifest, file)).toEqual(expect.arrayContaining(names))
  })
})
