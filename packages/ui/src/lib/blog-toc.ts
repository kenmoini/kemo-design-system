import type { BlogBlock } from './blog-types'

function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

/**
 * The table of contents. Generated ids carry a `section-` prefix, so they cannot meet the ids the
 * page owns (`comments`): a heading titled "Comments" becomes `section-comments`. An explicit `id`
 * is used verbatim and generated ids step around it.
 */
export function tocOf(body: BlogBlock[]): { id: string; text: string; level: 2 | 3 }[] {
  const taken = new Set<string>()
  for (const block of body) if (block.type === 'heading' && block.id) taken.add(block.id)
  const out: { id: string; text: string; level: 2 | 3 }[] = []
  for (const block of body) {
    if (block.type !== 'heading') continue
    let id = block.id
    if (!id) {
      const base = `section-${slugify(block.text) || 'section'}`
      id = base
      for (let n = 2; taken.has(id); n++) id = `${base}-${n}`
      taken.add(id)
    }
    out.push({ id, text: block.text, level: block.level })
  }
  return out
}
