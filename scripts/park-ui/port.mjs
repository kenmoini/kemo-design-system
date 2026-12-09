import path from 'node:path'

const toPosix = (p) => p.split(path.sep).join('/')

/** Collapse the checkbox recipe's `control: { control: {…} }` double nesting. */
export function collapseCheckboxControl(source) {
  const outerRe = /control:\s*\{\s*control:\s*\{/
  let out = source
  for (let m = outerRe.exec(out); m; m = outerRe.exec(out)) {
    const outerOpen = m.index + m[0].indexOf('{')
    const innerOpen = m.index + m[0].lastIndexOf('{')
    const innerClose = matchingBrace(out, innerOpen)
    const outerClose = matchingBrace(out, outerOpen)
    if (
      innerClose < 0 ||
      outerClose < 0 ||
      out.slice(innerClose + 1, outerClose).replace(/[\s,]/g, '') !== ''
    )
      break
    const inner = out
      .slice(innerOpen + 1, innerClose)
      .split('\n')
      .map((l) => l.replace(/^ {2}/, ''))
      .join('\n')
    out = `${out.slice(0, m.index)}control: {${inner}}${out.slice(outerClose + 1)}`
  }
  return out
}

function matchingBrace(source, open) {
  let depth = 0
  for (let i = open; i < source.length; i++) {
    if (source[i] === '{') depth++
    else if (source[i] === '}' && --depth === 0) return i
  }
  return -1
}

/** Track our hand-written `PasswordInput` in the input recipe's `jsx` list. Idempotent. */
export function trackPasswordInput(source) {
  return source.replace(/jsx:\s*\[([^\]]*)\]/, (match, items) =>
    /(['"])PasswordInput\1/.test(items) ? match : `jsx: [${items.trim()}, 'PasswordInput']`,
  )
}

/** Render `Card.Footer` as a div (Park: h3) so footer buttons stay out of a heading. Idempotent. */
export function cardFooterAsDiv(source) {
  return source.replace(/(withContext\(\s*ark\.)h3(\s*,\s*(['"])footer\3\s*\))/, '$1div$2')
}

/** Use a token this theme has for the field's required asterisk (`colorPalette.solid` is not one). Idempotent. */
export function requiredIndicatorColor(source) {
  return source.replace(
    /(requiredIndicator:\s*\{\s*color:\s*)(['"])colorPalette\.solid\2/,
    "$1'colorPalette.solid.bg'",
  )
}

/** Let the skeleton's `circle` radius win over the `loading` radius (variant order is not reliable). Idempotent. */
export function skeletonCircleRadius(source) {
  if (/compoundVariants/.test(source)) return source
  return source.replace(
    /(\n\s*)defaultVariants:/,
    "$1compoundVariants: [{ loading: true, circle: true, css: { borderRadius: 'full' } }],$1defaultVariants:",
  )
}

/** Stack the select and menu recipes' floating content at `popover`, above the drawer and dialog (`modal`). Idempotent. */
export function raiseDropdownLayer(source) {
  return source
    .replace(/(zIndex:\s*['"])dropdown(['"])/g, '$1popover$2')
    .replace(/(['"]zIndex\.)dropdown(['"])/g, '$1popover$2')
}

/** Use a token this theme has for the accordion's focus ring (`colorPalette.focusRing` is not one). Idempotent. */
export function accordionFocusRing(source) {
  return source.replace(/(['"])colorPalette\.focusRing\1/g, "'colorPalette.solid.bg'")
}

/** Use a token this theme has for the radio card's subtle border (`gray.subtle.border` is not one). Idempotent. */
export function radioCardSubtleBorder(source) {
  return source.replace(/(['"])gray\.subtle\.border\1/g, "'gray.outline.border'")
}

/**
 * The rating group's empty stars: Park colours them `gray.subtle.bg`, a surface tone at 6% alpha that
 * all but disappears on a card. `gray.8` is the palette's strong border step, visible in both themes
 * and still clearly lighter than a filled star. Idempotent.
 */
export function ratingEmptyStar(source) {
  return source.replace(
    /((['"])& \[data-bg\]\2:\s*\{\s*color:\s*)(['"])gray\.subtle\.bg\3/,
    "$1'gray.8'",
  )
}

/**
 * The theme's `invalid` condition without `:user-invalid`: the house forms validate on Send and mark a
 * field in error with `data-invalid` / `aria-invalid`, while the browser's pseudo-class turned a
 * required or typed field red as soon as it was edited and left, with no message. Idempotent.
 */
export function invalidWithoutUserInvalid(source) {
  return source.replace(/(\binvalid:\s*(['"])&:is\()\s*:user-invalid\s*,\s*/, '$1')
}

/** Slider thumb focus ring: `colorPalette.solid` names a group, and `ringOffsetColor` is no utility here. Idempotent. */
export function sliderRing(source) {
  return source
    .replace(/(ringColor:\s*)(['"])colorPalette\.solid\2/, "$1'colorPalette.solid.bg'")
    .replace(/^[ \t]*ringOffsetColor:[^\n]*\n/m, '')
}

/** Pass `orientation` through the slider root's style context to Ark, as segment-group does. Idempotent. */
export function sliderOrientation(source) {
  return source.replace(
    /(export const Root = withProvider\(Slider\.Root, (['"])root\2)\)/,
    "$1, {\n  forwardProps: ['orientation'],\n})",
  )
}

/**
 * Image `fit` and `align` are runtime values Panda cannot extract: pass them as an inline style, and
 * type them as plain CSS values (an inline style takes no responsive or conditional value). Idempotent.
 */
export function imageInlineFit(source) {
  return source
    .replace(
      /import \{ forwardRef \} from 'react'/,
      "import { forwardRef, type CSSProperties } from 'react'",
    )
    .replace(
      /import type \{ HTMLStyledProps, SystemStyleObject \}/,
      'import type { HTMLStyledProps }',
    )
    .replace(/SystemStyleObject(\[['"]object(?:Fit|Position)['"]\])/g, 'CSSProperties$1')
    .replace(
      /const \{ align, fit = ('cover'), \.\.\.rest \} = props/,
      'const { align, fit = $1, style, ...rest } = props',
    )
    .replace(
      /objectFit=\{fit\} objectPosition=\{align\} \{\.\.\.rest\} \/>/,
      '{...rest}\n      style={{ objectFit: fit, objectPosition: align, ...style }}\n    />',
    )
}

/** The theme's keyframes are `fade-in` and `fade-out`; Park's picker recipes name `fadeIn` and `fadeOut`. Idempotent. */
export function pickerKeyframes(source) {
  return source.replace(
    /(animation:\s*['"])fade(In|Out)\b/g,
    (_, head, dir) => `${head}fade-${dir.toLowerCase()}`,
  )
}

/** Date picker day cell: `colorPalette.solid` names a group and `colorPalette.contrast` is no token here. Idempotent. */
export function datePickerTokens(source) {
  return source
    .replace(/(['"])colorPalette\.solid\1/g, "'colorPalette.solid.bg'")
    .replace(/(['"])colorPalette\.contrast\1/g, "'colorPalette.solid.fg'")
}

/** Color picker swatch ring: this theme's tokens are `border` and `canvas`. Idempotent. */
export function colorPickerVars(source) {
  return source
    .replace(/var\(--colors-border-emphasized\)/g, 'var(--colors-border)')
    .replace(/var\(--colors-bg-default\)/g, 'var(--colors-canvas)')
}

/**
 * File upload: import `Span` from its own file (the folder barrel would be a cycle), guard the indexed
 * read for `noUncheckedIndexedAccess`, and declare the empty list props as a type alias. Idempotent.
 */
export function fileUploadFixes(source) {
  return source
    .replace(/import \{ Span \} from (['"])@\/components\/ui\1/, "import { Span } from './span'")
    .replace(/interface (FileUploadListProps) extends (\w+) \{\}/, 'type $1 = $2')
    .replace(/return acceptedFiles\[0\]\.name\b/, 'return acceptedFiles[0]?.name ?? fallback')
}

// Depth of `index` below the brace at `open` (1 = directly inside it).
function depthBelow(source, open, index) {
  let depth = 0
  for (let i = open; i < index; i++) {
    if (source[i] === '{') depth++
    else if (source[i] === '}') depth--
  }
  return depth
}

/**
 * Draw the disabled state on one `base` slot of a recipe, with upstream's own idiom
 * (`_disabled: { layerStyle: 'disabled' }`, as in the accordion and combobox recipes). The slot is the
 * outermost part that carries `data-disabled`, so the control dims once. A slot that already has a
 * `_disabled` rule is left alone. Idempotent.
 */
export function disabledLayer(source, slot) {
  const base = /(?:^|\n)[ \t]*base:\s*\{/.exec(source)
  if (!base) return source
  const baseOpen = base.index + base[0].length - 1
  const baseClose = matchingBrace(source, baseOpen)
  const slotRe = new RegExp(`\\n([ \\t]*)${slot}:\\s*\\{`, 'g')
  slotRe.lastIndex = baseOpen
  for (let m = slotRe.exec(source); m && m.index < baseClose; m = slotRe.exec(source)) {
    if (depthBelow(source, baseOpen, m.index) !== 1) continue
    const open = m.index + m[0].length - 1
    const close = matchingBrace(source, open)
    if (close < 0 || /\b_disabled\s*:/.test(source.slice(open, close))) return source
    const head = source.slice(0, close).trimEnd()
    const comma = /[{,]$/.test(head) ? '' : ','
    const indent = `${m[1]}  `
    const rule = `${indent}_disabled: {\n${indent}  layerStyle: 'disabled',\n${indent}},`
    return `${head}${comma}\n${rule}\n${m[1]}${source.slice(close)}`
  }
  return source
}

// The part of each recipe that carries `data-disabled` and holds the rest of the control: the slider's
// root; the rating group's control (Zag puts no `data-disabled` on its root); each radio card, as
// upstream's radio group recipe does.
const DISABLED_SLOT = {
  'slider.ts': 'root',
  'rating-group.ts': 'control',
  'radio-card-group.ts': 'item',
}

/** Apply the Panda v1 -> v2 transforms to one registry file. Idempotent. */
export function portSource(source, filePath, uiRoot) {
  let rel = toPosix(path.relative(path.dirname(filePath), uiRoot))
  if (!rel.startsWith('.')) rel = rel ? `./${rel}` : '.'
  let out = source.replace(/\bcreateStyleContext\b/g, 'createSlotRecipeContext')
  out = out.replace(
    /(import\s+type\s*\{[^}]*\}\s*from\s*)(['"])@pandacss\/dev\2/g,
    "$1'@pandacss/types'",
  )
  out = out.replace(/(from\s*)(['"])styled-system\//g, `$1$2${rel}/styled-system/`)
  if (path.basename(filePath).startsWith('checkbox')) out = collapseCheckboxControl(out)
  if (path.basename(filePath) === 'input.ts') out = trackPasswordInput(out)
  if (path.basename(filePath) === 'card.tsx') out = cardFooterAsDiv(out)
  if (path.basename(filePath) === 'field.ts') out = requiredIndicatorColor(out)
  if (path.basename(filePath) === 'conditions.ts') out = invalidWithoutUserInvalid(out)
  if (path.basename(filePath) === 'accordion.ts') out = accordionFocusRing(out)
  if (path.basename(filePath) === 'radio-card-group.ts') out = radioCardSubtleBorder(out)
  if (path.basename(filePath) === 'rating-group.ts') out = ratingEmptyStar(out)
  if (path.basename(filePath) === 'slider.ts') out = sliderRing(out)
  if (path.basename(filePath) === 'slider.tsx') out = sliderOrientation(out)
  if (path.basename(filePath) === 'file-upload.tsx') out = fileUploadFixes(out)
  if (path.basename(filePath) === 'image.tsx') out = imageInlineFit(out)
  if (['date-picker.ts', 'color-picker.ts'].includes(path.basename(filePath)))
    out = pickerKeyframes(out)
  if (path.basename(filePath) === 'date-picker.ts') out = datePickerTokens(out)
  if (path.basename(filePath) === 'color-picker.ts') out = colorPickerVars(out)
  if (path.basename(filePath) === 'skeleton.ts') out = skeletonCircleRadius(out)
  if (toPosix(filePath).includes('/theme/recipes/')) {
    out = raiseDropdownLayer(out)
    const disabledSlot = DISABLED_SLOT[path.basename(filePath)]
    if (disabledSlot) out = disabledLayer(out, disabledSlot)
  }
  return out
}

const condition = (pattern, text, transform) => ({ pattern, text, transform })

const DISABLED_DRAWN = condition(
  /_disabled:\s*\{\s*layerStyle:\s*(['"])disabled\1/,
  "_disabled: { layerStyle: 'disabled' }",
  'disabledLayer',
)

/** Park's text that a transform rewrites: no ported file may still contain it. */
export const PORT_ABSENT = [
  condition(/zIndex:\s*(['"])dropdown\1/, "zIndex: 'dropdown'", 'raiseDropdownLayer'),
  condition(/(['"])zIndex\.dropdown\1/, "'zIndex.dropdown'", 'raiseDropdownLayer'),
  condition(/colorPalette\.focusRing\b/, 'colorPalette.focusRing', 'accordionFocusRing'),
  condition(/gray\.subtle\.border\b/, 'gray.subtle.border', 'radioCardSubtleBorder'),
  condition(
    /\banimation\w*:\s*(['"])[^'"\n]*\bfade(?:In|Out)\b/,
    "an animation naming 'fadeIn' or 'fadeOut'",
    'pickerKeyframes',
  ),
  condition(
    /(['"])colorPalette\.(?:solid|contrast)\1/,
    "'colorPalette.solid' or 'colorPalette.contrast'",
    'requiredIndicatorColor, sliderRing or datePickerTokens',
  ),
  condition(/\bringOffsetColor\b/, 'ringOffsetColor', 'sliderRing'),
  condition(/--colors-border-emphasized\b/, '--colors-border-emphasized', 'colorPickerVars'),
  condition(/--colors-bg-default\b/, '--colors-bg-default', 'colorPickerVars'),
  condition(/@\/components\/ui/, '@/components/ui', 'fileUploadFixes'),
  condition(/objectFit=\{/, 'objectFit={', 'imageInlineFit'),
  condition(/:(?:user-)?invalid\b/, "':user-invalid' or ':invalid'", 'invalidWithoutUserInvalid'),
  // Panda's base preset has its own `userInvalid` condition (`&:is(:user-invalid,
  // [data-user-invalid])`): a recipe using it would bring the early red back without the
  // pseudo-class in its text.
  condition(/\b_userInvalid\b/, '_userInvalid', 'invalidWithoutUserInvalid'),
  // Its `outOfRange` (`&:is(:out-of-range, [data-outside-range])`) is the other preset condition
  // that the browser alone can match and that would read as invalid: on a number or date input
  // holding a value outside its min or max, before any Send.
  condition(
    /\b_outOfRange\b|:out-of-range\b/,
    "'_outOfRange' or ':out-of-range'",
    'invalidWithoutUserInvalid',
  ),
]

/**
 * Text a transform adds, by file under `packages/ui/src`. A transform that adds something leaves
 * nothing wrong to find when it stops matching, so its result is looked for instead.
 */
export const PORT_REQUIRED = {
  'components/ui/slider.tsx': [
    condition(
      /forwardProps:\s*\[\s*(['"])orientation\1\s*\]/,
      "forwardProps: ['orientation']",
      'sliderOrientation',
    ),
  ],
  // The whole condition: a change to Park's text, or the line gone (which would leave Panda's own
  // `&:is(:invalid, [data-invalid], [aria-invalid=true])`), fails the sync instead of bringing a
  // browser pseudo-class back.
  'theme/conditions.ts': [
    condition(
      /\binvalid:\s*(['"])&:is\(\[data-invalid\], \[aria-invalid=true\]\)\1/,
      "invalid: '&:is([data-invalid], [aria-invalid=true])'",
      'invalidWithoutUserInvalid',
    ),
  ],
  'theme/recipes/input.ts': [
    condition(/(['"])PasswordInput\1/, "'PasswordInput'", 'trackPasswordInput'),
  ],
  'theme/recipes/radio-card-group.ts': [DISABLED_DRAWN],
  'theme/recipes/rating-group.ts': [
    DISABLED_DRAWN,
    condition(
      /(['"])& \[data-bg\]\1:\s*\{\s*color:\s*(['"])gray\.8\2/,
      "'& [data-bg]': { color: 'gray.8' }",
      'ratingEmptyStar',
    ),
  ],
  'theme/recipes/skeleton.ts': [
    condition(/\bcompoundVariants\b/, 'compoundVariants', 'skeletonCircleRadius'),
  ],
  'theme/recipes/slider.ts': [DISABLED_DRAWN],
}

/** What the port transforms must leave in one ported file, as human-readable messages. */
export function checkPortConditions(filePath, source) {
  const file = toPosix(filePath)
  const problems = []
  for (const c of PORT_ABSENT)
    if (c.pattern.test(source)) problems.push(`still has ${c.text} (${c.transform} did not apply)`)
  for (const [name, conditions] of Object.entries(PORT_REQUIRED))
    if (file === name || file.endsWith(`/${name}`))
      for (const c of conditions)
        if (!c.pattern.test(source)) problems.push(`lacks ${c.text} (${c.transform} did not apply)`)
  return problems
}

/** Leftover Panda v1 patterns, as human-readable messages. */
export function checkPorted(source) {
  const problems = []
  if (/\bcreateStyleContext\b/.test(source))
    problems.push("uses 'createStyleContext' (expected createSlotRecipeContext)")
  if (/from\s*['"]styled-system\//.test(source))
    problems.push("has bare 'styled-system/' import (expected relative path)")
  if (/import\s+type\s*\{[^}]*\}\s*from\s*['"]@pandacss\/dev['"]/.test(source))
    problems.push("has type import from '@pandacss/dev' (expected '@pandacss/types')")
  return problems
}

export function detectRecipeKind(source) {
  return /defineSlotRecipe\(/.test(source) || /^\s*slots:/m.test(source) ? 'slotRecipe' : 'recipe'
}

const importedName = (line) => /import\s*\{\s*(\w+)\s*\}/.exec(line)?.[1]

function addImport(source, importLine) {
  return source.split('\n').some((l) => l.trim() === importLine.trim())
    ? source
    : `${importLine}\n${source}`
}

function addKey(source, constName, key) {
  const re = new RegExp(`(export const ${constName}\\s*=\\s*\\{)([^}]*)(\\})`)
  const m = re.exec(source)
  if (!m) throw new Error(`Could not find 'export const ${constName} = {…}'`)
  const keys = new Set(
    m[2]
      .split(',')
      .map((k) => k.trim())
      .filter(Boolean),
  )
  keys.add(key)
  const body = [...keys]
    .sort()
    .map((k) => `  ${k},\n`)
    .join('')
  return source.replace(re, `$1\n${body}$3`)
}

export function registerRecipe(indexSource, importLine, kind) {
  const name = importedName(importLine)
  if (!name) throw new Error(`Cannot read identifier from import line: ${importLine}`)
  return addKey(
    addImport(indexSource, importLine),
    kind === 'slotRecipe' ? 'slotRecipes' : 'recipes',
    name,
  )
}

/** Export statements in `text`, each kept whole (a multi-line `export {…} from` is one statement). */
function exportStatements(text) {
  return [...text.matchAll(/\bexport\b[\s\S]*?\bfrom\s*(['"])[^'"]+\1;?/g)].map((m) => m[0].trim())
}

// Formatting-insensitive identity of a statement: whitespace collapsed, trailing comma dropped.
const statementKey = (s) =>
  s
    .replace(/\s+/g, ' ')
    .replace(/,\s*\}/, ' }')
    .replace(/\{\s*/, '{ ')
    .replace(/;$/, '')

/** Add the export statement(s) in `exportText` to a barrel, once each, sorted by module path. */
export function appendExport(indexSource, exportText) {
  const target = (s) => /from\s*['"]([^'"]+)['"]/.exec(s)?.[1] ?? s
  const statements = new Map()
  for (const s of [...exportStatements(indexSource), ...exportStatements(exportText)])
    if (!statements.has(statementKey(s))) statements.set(statementKey(s), s)
  return `${[...statements.values()].sort((a, b) => target(a).localeCompare(target(b))).join('\n')}\n`
}

export function appendColor(barrelSource, name) {
  return addKey(addImport(barrelSource, `import { ${name} } from './${name}'`), 'colors', name)
}

export function findMissingPalettes(recipeSources, available) {
  const have = new Set(available)
  const missing = new Set()
  for (const src of recipeSources)
    for (const m of src.matchAll(/colorPalette:\s*(['"])([\w-]+)\1/g))
      if (!have.has(m[2])) missing.add(m[2])
  return [...missing].sort()
}
