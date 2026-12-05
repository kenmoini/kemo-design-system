import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { componentGroups, sectionId } from './component-groups'

const barrel = readFileSync(
  new URL('../../../../packages/ui/src/components/ui/index.ts', import.meta.url),
  'utf8',
)

/** Every value name the barrel exports; type-only names are skipped. */
function barrelNames(): string[] {
  const names: string[] = []
  for (const match of barrel.matchAll(/export\s+\*\s+as\s+(\w+)\s+from/g)) names.push(match[1]!)
  for (const match of barrel.matchAll(/export\s*\{([^}]*)\}\s*from/g)) {
    for (const part of match[1]!.split(',')) {
      const name = part.trim()
      if (name && !name.startsWith('type ')) names.push(name)
    }
  }
  return names
}

const sections = componentGroups.flatMap((group) => group.sections)

describe('componentGroups', () => {
  it('finds the barrel names, so the coverage tests are not vacuous', () => {
    const names = barrelNames()
    expect(names.length).toBeGreaterThanOrEqual(60)
    for (const known of ['Button', 'DatePicker', 'toaster']) expect(names).toContain(known)
  })

  it('lists the nine groups in tab order', () => {
    expect(componentGroups.map((group) => group.id)).toEqual([
      'buttons',
      'forms',
      'pickers',
      'overlays',
      'navigation',
      'data-display',
      'surfaces',
      'typography',
      'layout',
    ])
  })

  it('puts every barrel export in exactly one section', () => {
    const listed = sections.flatMap((entry) => entry.exports)
    for (const name of barrelNames()) {
      expect(
        listed.filter((candidate) => candidate === name),
        name,
      ).toHaveLength(1)
    }
  })

  it('lists no name the barrel does not export', () => {
    const exported = new Set(barrelNames())
    for (const entry of sections) {
      for (const name of entry.exports) expect(exported.has(name), name).toBe(true)
    }
  })

  it('has unique section titles and anchor ids', () => {
    const titles = sections.map((entry) => entry.title)
    expect(new Set(titles).size).toBe(titles.length)
    const ids = titles.map(sectionId)
    expect(new Set(ids).size).toBe(ids.length)
  })
})

describe('sectionId', () => {
  it('is kebab case', () => {
    expect(sectionId('Date picker')).toBe('date-picker')
    expect(sectionId('Button')).toBe('button')
  })
})
