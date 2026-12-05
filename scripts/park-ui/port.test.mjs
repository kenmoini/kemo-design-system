import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  accordionFocusRing,
  appendColor,
  appendExport,
  cardFooterAsDiv,
  checkPorted,
  collapseCheckboxControl,
  colorPickerVars,
  datePickerTokens,
  detectRecipeKind,
  fileUploadFixes,
  findMissingPalettes,
  imageInlineFit,
  pickerKeyframes,
  portSource,
  raiseDropdownLayer,
  radioCardSubtleBorder,
  requiredIndicatorColor,
  registerRecipe,
  skeletonCircleRadius,
  sliderOrientation,
  sliderRing,
  trackPasswordInput,
} from './port.mjs'

const UI_ROOT = 'packages/ui'
const CARD = 'packages/ui/src/components/ui/card.tsx'
const CARD_SRC = `'use client'
import { createStyleContext, styled } from 'styled-system/jsx'
import type { HTMLStyledProps } from 'styled-system/jsx'
import { card } from 'styled-system/recipes'

const { withProvider, withContext } = createStyleContext(card)
`

const CHECKBOX_SNIPPET = `variant: {
  solid: {
    control: {
      control: {
        borderColor: 'border',
        _checked: {
          bg: 'colorPalette.solid.bg',
        },
      },
    },
  },
  surface: {
    control: {
      bg: 'x',
    },
  },
}`

test('portSource rewrites styled-system imports and createStyleContext', () => {
  const out = portSource(CARD_SRC, CARD, UI_ROOT)
  assert.match(
    out,
    /import \{ createSlotRecipeContext, styled \} from '\.\.\/\.\.\/\.\.\/styled-system\/jsx'/,
  )
  assert.match(out, /import type \{ HTMLStyledProps \} from '\.\.\/\.\.\/\.\.\/styled-system\/jsx'/)
  assert.match(out, /from '\.\.\/\.\.\/\.\.\/styled-system\/recipes'/)
  assert.match(out, /createSlotRecipeContext\(card\)/)
  assert.deepEqual(checkPorted(out), [])
})

test('portSource rewrites type imports from @pandacss/dev', () => {
  const src = `import type { RecipeConfig } from '@pandacss/dev'\n`
  assert.equal(
    portSource(src, 'packages/ui/src/theme/recipes/x.ts', UI_ROOT),
    `import type { RecipeConfig } from '@pandacss/types'\n`,
  )
})

test('portSource is idempotent', () => {
  const once = portSource(CARD_SRC, CARD, UI_ROOT)
  assert.equal(portSource(once, CARD, UI_ROOT), once)
})

test('portSource leaves value imports from @pandacss/dev untouched', () => {
  const src = `import { defineRecipe } from '@pandacss/dev'\n`
  assert.equal(portSource(src, 'packages/ui/src/theme/recipes/x.ts', UI_ROOT), src)
})

test('portSource computes relative paths per file depth', () => {
  const out = portSource(
    `import { css } from 'styled-system/css'\n`,
    'packages/ui/src/theme/recipes/x.ts',
    UI_ROOT,
  )
  assert.equal(out, `import { css } from '../../../styled-system/css'\n`)
})

test('collapseCheckboxControl collapses double nesting to one level', () => {
  const out = collapseCheckboxControl(CHECKBOX_SNIPPET)
  assert.doesNotMatch(out, /control:\s*\{\s*control:/)
  assert.equal(out.match(/control:/g).length, 2)
  assert.match(out, /solid: \{\n\s+control: \{\n\s+borderColor: 'border'/)
  assert.match(out, /surface: \{\n\s+control: \{\n\s+bg: 'x'/)
  assert.equal(collapseCheckboxControl(out), out)
})

test('checkPorted flags each violation and passes clean input', () => {
  assert.equal(checkPorted(`createStyleContext(a)`).length, 1)
  assert.equal(checkPorted(`import { css } from 'styled-system/css'`).length, 1)
  assert.equal(checkPorted(`import type { RecipeConfig } from '@pandacss/dev'`).length, 1)
  assert.equal(
    checkPorted(
      `import { createStyleContext } from 'styled-system/jsx'\nimport type { A } from '@pandacss/dev'`,
    ).length,
    3,
  )
  assert.deepEqual(
    checkPorted(`import { defineRecipe } from '@pandacss/dev'\ncreateSlotRecipeContext(a)`),
    [],
  )
})

test('detectRecipeKind distinguishes recipe and slot recipe', () => {
  assert.equal(detectRecipeKind(`export const a = defineRecipe({ className: 'a' })`), 'recipe')
  assert.equal(detectRecipeKind(`export const a = defineSlotRecipe({ slots: [] })`), 'slotRecipe')
  assert.equal(detectRecipeKind(`export const a = {\n  slots: ['x'],\n}`), 'slotRecipe')
})

test('registerRecipe adds import and key once across calls', () => {
  let src = `export const recipes = {}\nexport const slotRecipes = {}\n`
  const line = `import { button } from './button'`
  src = registerRecipe(src, line, 'recipe')
  src = registerRecipe(src, line, 'recipe')
  src = registerRecipe(src, `import { card } from './card'`, 'slotRecipe')
  src = registerRecipe(src, `import { card } from './card'`, 'slotRecipe')
  src = registerRecipe(src, `import { badge } from './badge'`, 'recipe')
  assert.equal(src.match(/import \{ button \}/g).length, 1)
  assert.equal(src.match(/import \{ card \}/g).length, 1)
  assert.match(src, /export const recipes = \{[^}]*\bbutton\b[^}]*\}/)
  assert.match(src, /export const recipes = \{[^}]*\bbadge\b[^}]*\}/)
  assert.match(src, /export const slotRecipes = \{[^}]*\bcard\b[^}]*\}/)
  assert.doesNotMatch(src.match(/export const recipes = \{[^}]*\}/)[0], /card/)
  assert.equal(registerRecipe(src, line, 'recipe'), src)
})

test('appendExport appends once and sorts', () => {
  let src = ''
  src = appendExport(src, `export * as Card from './card'`)
  src = appendExport(src, `export { Button } from './button'`)
  src = appendExport(src, `export * as Card from './card'`)
  assert.equal(src, `export { Button } from './button'\nexport * as Card from './card'\n`)
})

test('appendExport keeps multi-line export statements whole', () => {
  // Shape of Park UI's skeleton registry item `exports` string.
  const skeleton = `export {
  Skeleton,
  SkeletonCircle,
  type SkeletonCircleProps,
  type SkeletonProps,
  SkeletonText,
  type SkeletonTextProps,
} from './skeleton'`
  let src = appendExport('', `export { Span, type SpanProps } from './span'`)
  src = appendExport(src, skeleton)
  src = appendExport(src, `export * as Alert from './alert'`)
  assert.equal(
    src,
    `export * as Alert from './alert'\n${skeleton}\nexport { Span, type SpanProps } from './span'\n`,
  )
  // Re-adding the statement, also wrapped differently, is a no-op.
  assert.equal(appendExport(src, skeleton), src)
  assert.equal(appendExport(src, skeleton.replace(/\s+/g, ' ')), src)
})

test('appendExport accepts text holding several statements', () => {
  const src = appendExport(
    '',
    `export { B } from './b'\nexport {\n  A,\n  type AProps,\n} from './a'\n`,
  )
  assert.equal(src, `export {\n  A,\n  type AProps,\n} from './a'\nexport { B } from './b'\n`)
})

test('appendColor adds import and key once', () => {
  let src = `export const colors = {}\n`
  src = appendColor(src, 'red')
  src = appendColor(src, 'red')
  src = appendColor(src, 'blue')
  assert.equal(src.match(/import \{ red \} from '\.\/red'/g).length, 1)
  assert.match(src, /export const colors = \{[^}]*\bred\b[^}]*\}/)
  assert.match(src, /export const colors = \{[^}]*\bblue\b[^}]*\}/)
  assert.equal(appendColor(src, 'blue'), src)
})

test('findMissingPalettes returns unavailable palette names', () => {
  assert.deepEqual(
    findMissingPalettes([`colorPalette: 'blue'`, `colorPalette: 'gray'`], ['gray']),
    ['blue'],
  )
  assert.deepEqual(
    findMissingPalettes(
      [`colorPalette: "red", bg: 'colorPalette.solid.bg', colorPalette: 'red'`],
      [],
    ),
    ['red'],
  )
})

test('portSource tracks PasswordInput in the input recipe only, once', () => {
  const src = `export const input = {\n  jsx: ['Input', 'Field.Input'],\n}\n`
  const file = 'packages/ui/src/theme/recipes/input.ts'
  const out = portSource(src, file, UI_ROOT)
  assert.match(out, /jsx: \['Input', 'Field\.Input', 'PasswordInput'\]/)
  assert.equal(portSource(out, file, UI_ROOT), out)
  assert.equal(trackPasswordInput(out), out)
  assert.equal(portSource(src, 'packages/ui/src/theme/recipes/badge.ts', UI_ROOT), src)
})

test('portSource renders Card.Footer as a div in card.tsx only, once', () => {
  const src = `export const Footer = withContext(ark.h3, 'footer')
export const Title = withContext(ark.h3, 'title')
`
  const out = portSource(src, CARD, UI_ROOT)
  assert.match(out, /export const Footer = withContext\(ark\.div, 'footer'\)/)
  assert.match(out, /export const Title = withContext\(ark\.h3, 'title'\)/)
  assert.equal(portSource(out, CARD, UI_ROOT), out)
  assert.equal(cardFooterAsDiv(out), out)
  const other = 'packages/ui/src/components/ui/dialog.tsx'
  assert.equal(portSource(src, other, UI_ROOT), src)
})

const FIELD = 'packages/ui/src/theme/recipes/field.ts'
const SKELETON = 'packages/ui/src/theme/recipes/skeleton.ts'

test('portSource uses a real token for the required indicator in field.ts only, once', () => {
  const src = `requiredIndicator: {\n  color: 'colorPalette.solid',\n},\nhelperText: {\n  color: 'colorPalette.solid',\n},\n`
  const out = portSource(src, FIELD, UI_ROOT)
  assert.match(out, /requiredIndicator: \{\n {2}color: 'colorPalette\.solid\.bg',/)
  assert.match(out, /helperText: \{\n {2}color: 'colorPalette\.solid',/)
  assert.equal(portSource(out, FIELD, UI_ROOT), out)
  assert.equal(requiredIndicatorColor(out), out)
  assert.equal(portSource(src, 'packages/ui/src/theme/recipes/badge.ts', UI_ROOT), src)
})

test('portSource lets the skeleton circle win over the loading radius, once', () => {
  const src = `  },\n\n  defaultVariants: {\n    loading: true,\n  },\n`
  const out = portSource(src, SKELETON, UI_ROOT)
  assert.match(
    out,
    /compoundVariants: \[\s*\{ loading: true, circle: true, css: \{ borderRadius: 'full' \} \},?\s*\],\s*defaultVariants/,
  )
  assert.equal(portSource(out, SKELETON, UI_ROOT), out)
  assert.equal(skeletonCircleRadius(out), out)
  assert.equal(portSource(src, 'packages/ui/src/theme/recipes/badge.ts', UI_ROOT), src)
})

test('portSource raises the dropdown layer in recipes, once', () => {
  const select = `content: {\n  zIndex: 'dropdown',\n},\n`
  const menu = `content: {\n  '--menu-z-index': 'zIndex.dropdown',\n},\n`
  const dq = `a: { zIndex: "dropdown" }, b: "zIndex.dropdown"`
  const path = 'packages/ui/src/theme/recipes/select.ts'
  const outSelect = portSource(select, path, UI_ROOT)
  assert.match(outSelect, /zIndex: 'popover'/)
  const outMenu = portSource(menu, 'packages/ui/src/theme/recipes/menu.ts', UI_ROOT)
  assert.match(outMenu, /'--menu-z-index': 'zIndex\.popover'/)
  assert.equal(raiseDropdownLayer(dq), `a: { zIndex: "popover" }, b: "zIndex.popover"`)
  assert.equal(portSource(outSelect, path, UI_ROOT), outSelect)
  assert.equal(raiseDropdownLayer(outMenu), outMenu)
  // Not a recipe file: untouched.
  assert.equal(portSource(select, 'packages/ui/src/components/ui/select.tsx', UI_ROOT), select)
})

test('portSource gives the accordion focus ring a real token, in accordion.ts only, once', () => {
  const src = `_focusVisible: {\n  outline: '2px solid',\n  outlineColor: 'colorPalette.focusRing',\n},\n`
  const path = 'packages/ui/src/theme/recipes/accordion.ts'
  const out = portSource(src, path, UI_ROOT)
  assert.match(out, /outlineColor: 'colorPalette\.solid\.bg',/)
  assert.doesNotMatch(out, /focusRing/)
  assert.equal(portSource(out, path, UI_ROOT), out)
  assert.equal(accordionFocusRing(out), out)
  assert.equal(portSource(src, 'packages/ui/src/theme/recipes/badge.ts', UI_ROOT), src)
})

test('portSource gives the radio card subtle border a real token, in radio-card-group.ts only, once', () => {
  const src = `item: {\n  background: 'gray.subtle.bg',\n  color: 'gray.subtle.fg',\n},\nitemControl: {\n  borderWidth: '1px',\n  borderColor: 'gray.subtle.border',\n},\n`
  const path = 'packages/ui/src/theme/recipes/radio-card-group.ts'
  const out = portSource(src, path, UI_ROOT)
  assert.match(out, /borderColor: 'gray\.outline\.border',/)
  assert.match(out, /background: 'gray\.subtle\.bg',/)
  assert.match(out, /color: 'gray\.subtle\.fg',/)
  assert.equal(portSource(out, path, UI_ROOT), out)
  assert.equal(radioCardSubtleBorder(out), out)
  assert.equal(portSource(src, 'packages/ui/src/theme/recipes/badge.ts', UI_ROOT), src)
})

test('portSource fixes the slider thumb focus ring, in slider.ts only, once', () => {
  const src = `_focusVisible: {\n        ring: '2px',\n        ringColor: 'colorPalette.solid',\n        ringOffset: '2px',\n        ringOffsetColor: 'bg',\n      },\n`
  const path = 'packages/ui/src/theme/recipes/slider.ts'
  const out = portSource(src, path, UI_ROOT)
  assert.match(out, /ringColor: 'colorPalette\.solid\.bg',/)
  assert.match(out, /ringOffset: '2px',/)
  assert.doesNotMatch(out, /ringOffsetColor/)
  assert.equal(portSource(out, path, UI_ROOT), out)
  assert.equal(sliderRing(out), out)
  assert.equal(portSource(src, 'packages/ui/src/theme/recipes/badge.ts', UI_ROOT), src)
})

test('portSource forwards orientation from the slider root, in slider.tsx only, once', () => {
  const src = `export const Root = withProvider(Slider.Root, 'root')\nexport const RootProvider = withProvider(Slider.RootProvider, 'root')\n`
  const path = 'packages/ui/src/components/ui/slider.tsx'
  const out = portSource(src, path, UI_ROOT)
  assert.match(
    out,
    /export const Root = withProvider\(Slider\.Root, 'root', \{\n {2}forwardProps: \['orientation'\],\n\}\)/,
  )
  assert.match(out, /RootProvider = withProvider\(Slider\.RootProvider, 'root'\)/)
  assert.equal(portSource(out, path, UI_ROOT), out)
  assert.equal(sliderOrientation(out), out)
  assert.equal(portSource(src, 'packages/ui/src/components/ui/segment-group.tsx', UI_ROOT), src)
})

test('portSource moves the image fit and align to an inline style, in image.tsx only, once', () => {
  const src = `import { forwardRef } from 'react'\nimport type { HTMLStyledProps, SystemStyleObject } from 'styled-system/types'\ninterface O {\n  fit?: SystemStyleObject['objectFit'] | undefined\n  align?: SystemStyleObject['objectPosition'] | undefined\n}\nexport const Image = forwardRef<HTMLImageElement, ImageProps>(function Image(props, ref) {\n  const { align, fit = 'cover', ...rest } = props\n  return <StyledImage ref={ref} objectFit={fit} objectPosition={align} {...rest} />\n})\n`
  const path = 'packages/ui/src/components/ui/image.tsx'
  const out = portSource(src, path, UI_ROOT)
  assert.match(out, /const \{ align, fit = 'cover', style, \.\.\.rest \} = props/)
  assert.match(out, /style=\{\{ objectFit: fit, objectPosition: align, \.\.\.style \}\}/)
  assert.doesNotMatch(out, /objectFit=\{fit\}/)
  assert.match(out, /import \{ forwardRef, type CSSProperties \} from 'react'/)
  assert.match(out, /fit\?: CSSProperties\['objectFit'\]/)
  assert.match(out, /align\?: CSSProperties\['objectPosition'\]/)
  assert.doesNotMatch(out, /SystemStyleObject/)
  assert.equal(portSource(out, path, UI_ROOT), out)
  assert.equal(imageInlineFit(out), out)
  assert.match(
    portSource(src, 'packages/ui/src/components/ui/avatar.tsx', UI_ROOT),
    /objectFit=\{fit\} objectPosition=\{align\}/,
  )
})

test('portSource names the picker keyframes as the theme does, in date-picker.ts and color-picker.ts only, once', () => {
  const src = `_open: {\n  animation: 'fadeIn 0.25s ease-out',\n},\n_closed: {\n  animation: 'fadeOut 0.2s ease-out',\n},\n`
  for (const file of ['date-picker.ts', 'color-picker.ts']) {
    const path = `packages/ui/src/theme/recipes/${file}`
    const out = portSource(src, path, UI_ROOT)
    assert.match(out, /animation: 'fade-in 0\.25s ease-out',/)
    assert.match(out, /animation: 'fade-out 0\.2s ease-out',/)
    assert.equal(portSource(out, path, UI_ROOT), out)
    assert.equal(pickerKeyframes(out), out)
  }
  assert.equal(portSource(src, 'packages/ui/src/theme/recipes/badge.ts', UI_ROOT), src)
})

test('portSource gives the date picker real tokens, in date-picker.ts only, once', () => {
  const src = `_today: {\n  _before: {\n    color: 'colorPalette.solid',\n  },\n},\n_selected: {\n  _before: {\n    color: 'colorPalette.contrast',\n  },\n},\n`
  const path = 'packages/ui/src/theme/recipes/date-picker.ts'
  const out = portSource(src, path, UI_ROOT)
  assert.match(out, /color: 'colorPalette\.solid\.bg',/)
  assert.match(out, /color: 'colorPalette\.solid\.fg',/)
  assert.doesNotMatch(out, /contrast/)
  assert.equal(portSource(out, path, UI_ROOT), out)
  assert.equal(datePickerTokens(out), out)
  assert.equal(portSource(src, 'packages/ui/src/theme/recipes/badge.ts', UI_ROOT), src)
})

test('portSource gives the color picker swatch real tokens, in color-picker.ts only, once', () => {
  const src = `boxShadow:\n  '0 0 0 1px var(--colors-border-emphasized), 0 0 0 2px var(--colors-bg-default) inset',\n`
  const path = 'packages/ui/src/theme/recipes/color-picker.ts'
  const out = portSource(src, path, UI_ROOT)
  assert.match(out, /var\(--colors-border\), 0 0 0 2px var\(--colors-canvas\) inset/)
  assert.doesNotMatch(out, /emphasized|bg-default/)
  assert.equal(portSource(out, path, UI_ROOT), out)
  assert.equal(colorPickerVars(out), out)
  assert.equal(portSource(src, 'packages/ui/src/theme/recipes/badge.ts', UI_ROOT), src)
})

test('portSource fixes the file upload component for this library, in file-upload.tsx only, once', () => {
  const src = `import { Span } from '@/components/ui'\n\ninterface FileUploadListProps extends ItemsBaseProps {}\n\n      if (acceptedFiles.length === 1) {\n        return acceptedFiles[0].name\n      }\n`
  const path = 'packages/ui/src/components/ui/file-upload.tsx'
  const out = portSource(src, path, UI_ROOT)
  assert.match(out, /import \{ Span \} from '\.\/span'/)
  assert.doesNotMatch(out, /@\/components\/ui/)
  assert.match(out, /type FileUploadListProps = ItemsBaseProps\n/)
  assert.doesNotMatch(out, /interface FileUploadListProps/)
  assert.match(out, /return acceptedFiles\[0\]\?\.name \?\? fallback/)
  assert.equal(portSource(out, path, UI_ROOT), out)
  assert.equal(fileUploadFixes(out), out)
  assert.equal(portSource(src, 'packages/ui/src/components/ui/card.tsx', UI_ROOT), src)
})
