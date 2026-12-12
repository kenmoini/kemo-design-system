import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

// `panda lib` writes what Panda extracted from each module. A host without `staticCss` gets CSS only
// for what this records, so every variant a shared wrapper can render must be recorded statically.
const MANIFEST = join(import.meta.dirname, '../dist/panda/buildinfo.json')
const PRESET = join(import.meta.dirname, '../dist/panda/preset.mjs')

interface Manifest {
  strings: string[]
  atoms: { p: number; v: number | { n: number } | boolean | null; c?: number[] }[]
  recipes: Record<'base' | 'variants' | 'compounds', { cls: number }[]>
  modules: Record<string, { atoms?: number[]; recipes?: number[] }>
}

function load(): Manifest {
  if (!existsSync(MANIFEST)) {
    throw new Error(`${MANIFEST} is missing: run \`pnpm --filter @kenmoini/ui lib\` first.`)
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
  // `EntityDialog` passes `size` to `Dialog.Root` as a conditional between the five literal sizes.
  [
    'src/components/dialogs/entity-dialog.tsx',
    ['xs', 'sm', 'md', 'lg', 'xl'].map((s) => `dialog__content--size_${s}`),
  ],
  // The Access tab passes `EntityDialog` a conditional between the five literal sizes.
  [
    'src/pages/access/entity-tab.tsx',
    ['xs', 'sm', 'md', 'lg', 'xl'].map((s) => `dialog__content--size_${s}`),
  ],
  // A call site of `EntityDialog`, which the dialog recipe's `jsx` list tracks.
  ['src/components/dialogs/confirm-dialog.tsx', ['dialog__content--size_sm']],
  // Guards Park's own default names: `Dialog.Root` with a literal size.
  ['src/pages/blog/subscribe-dialog.tsx', ['dialog__content--size_sm']],
]

describe('the Panda manifest', () => {
  const manifest = load()

  it.each(EXPECTED)('records what %s can render', (file, names) => {
    expect(recorded(manifest, file)).toEqual(expect.arrayContaining(names))
  })
})

// The built preset carries the recipes a host extends, with the component names each one tracks.
interface Preset {
  globalCss: { extend: Record<string, Record<string, unknown>> }
  theme: {
    extend: {
      recipes: Record<string, { jsx?: (string | RegExp)[] }>
      slotRecipes: Record<string, { jsx?: (string | RegExp)[] }>
    }
  }
}

async function loadPreset(): Promise<Preset> {
  if (!existsSync(PRESET)) {
    throw new Error(`${PRESET} is missing: run \`pnpm --filter @kenmoini/ui lib\` first.`)
  }
  return ((await import(/* @vite-ignore */ PRESET)) as { default: Preset }).default
}

describe('the built preset', () => {
  it('tracks Dialog and EntityDialog for the dialog recipe', async () => {
    const { slotRecipes } = (await loadPreset()).theme.extend
    expect(slotRecipes.dialog?.jsx).toEqual(expect.arrayContaining(['Dialog', 'EntityDialog']))
  })

  it('tracks Textarea and TextareaField for the textarea recipe', async () => {
    const { recipes } = (await loadPreset()).theme.extend
    expect(recipes.textarea?.jsx).toEqual(expect.arrayContaining(['Textarea', 'TextareaField']))
  })

  it('tracks the form fields that spread Input props for the input recipe', async () => {
    const { recipes } = (await loadPreset()).theme.extend
    expect(recipes.input?.jsx).toEqual(
      expect.arrayContaining([
        'Input',
        'Field.Input',
        'PasswordInput',
        'TextField',
        'PasswordField',
      ]),
    )
  })

  it('pads the document by the bar under a pinned SiteLayout bar, and not the bar itself', async () => {
    const { extend } = (await loadPreset()).globalCss
    // Hash targets, scripted scrolls and focus land below a sticky or overlay bar...
    expect(extend['html:has([data-header="sticky"], [data-header="overlay"])']).toEqual({
      scrollPaddingTop: '{sizes.14}',
    })
    // ...but the bar's own content is already clear of it: focus inside a pinned bar must not
    // scroll the page (its snap area is moved down by the padding it sits in).
    expect(extend['[data-header="sticky"] *, [data-header="overlay"] *']).toEqual({
      scrollMarginTop: 'calc(-1 * {sizes.14})',
      scrollMarginBottom: '{sizes.14}',
    })
  })

  it('still tracks Button, LinkButton and ActionButton for the button recipe', async () => {
    const { recipes } = (await loadPreset()).theme.extend
    expect(recipes.button?.jsx).toEqual(
      expect.arrayContaining(['Button', 'LinkButton', 'ActionButton']),
    )
  })
})
