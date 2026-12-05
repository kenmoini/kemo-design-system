# Adding Park UI components

Screenshots: [component pages](gallery/README.md#component-pages).

Components are copied from Park UI's public registry into `packages/ui/src/components/ui` and owned
in-repo.

```sh
make park-ui-add COMPONENTS="dialog menu"
pnpm format
```

The target runs `node scripts/park-ui/sync.mjs add dialog menu` followed by `panda codegen` in
`@kemo/ui`. It needs network access. `pnpm park-ui init|add <ids...> [--force] [--with-colors]|port`
exposes the script directly. Existing files that differ from the registry are skipped unless you
pass `--force`.

`--force` overwrites the requested items' files where they differ from the registry. The port
still runs, but any other local edit to a Park file is lost, so check `git diff` after a forced run.
`packages/ui/src/theme/tokens/fonts.ts` (DM Sans) and `packages/ui/src/theme/radii.ts` (XS radii)
are ours even though they sit at Park theme paths. Park's `__init` does not ship them today; if it
ever does, `pnpm park-ui init --force` will overwrite them.

`init` and `add` print a line such as `note      card needs packages: @ark-ui/react, react` for
each registry item with npm dependencies. The script does not install them: add any that
`packages/ui/package.json` does not already list with `pnpm --filter @kemo/ui add <pkg>`.

Park's registry targets Panda v1, so the script ports each file to the v2 API:

- `createStyleContext` becomes `createSlotRecipeContext`
- type imports from `@pandacss/dev` become `@pandacss/types`
- bare `styled-system/*` imports become relative imports
- the checkbox control nesting is fixed
- `'PasswordInput'` is added to the input recipe's `jsx` list
- `Card.Footer` renders a `div` instead of Park's `h3`, so footer buttons are not inside a heading
- the field recipe's required asterisk uses `colorPalette.solid.bg` (Park's `colorPalette.solid` is not a
  token here, so it was invisible with a neutral accent)
- the accordion recipe's focus ring uses `colorPalette.solid.bg` (Park's `colorPalette.focusRing` is not a
  token here)
- the radio card recipe's subtle border uses `gray.outline.border` (Park's `gray.subtle.border` is not a
  token here)
- the slider recipe's thumb focus ring uses `colorPalette.solid.bg` (Park's `colorPalette.solid` names a
  group) and drops `ringOffsetColor`, which is not a Panda utility in this setup
- `Slider.Root` lists `forwardProps: ['orientation']`, so the recipe's vertical variant reaches Ark
- `Image` passes `fit` and `align` as an inline `style` (`objectFit`, `objectPosition`, then the caller's
  own `style`), because Panda cannot extract runtime style-prop values; the two props are typed as plain
  CSS values (`CSSProperties`), since an inline style takes no responsive value
- `FileUpload` imports `Span` from `./span` (Park's `@/components/ui` alias would be a cycle through the
  barrel), guards `acceptedFiles[0]?.name` for `noUncheckedIndexedAccess`, and declares the empty list props
  as a type alias instead of an empty interface
- the skeleton recipe gets a compound variant so `SkeletonCircle` keeps a full radius over the loading
  radius
- the date picker and color picker recipes animate with `fade-in` and `fade-out` (Park's `fadeIn` and
  `fadeOut` are not keyframes in this theme, so the content opened and closed without a fade)
- the date picker recipe's today marker uses `colorPalette.solid.bg` and the selected day's marker
  `colorPalette.solid.fg` (Park's `colorPalette.solid` names a group and `colorPalette.contrast` is not a token)
- the color picker swatch ring uses `var(--colors-border)` and `var(--colors-canvas)` (Park's
  `--colors-border-emphasized` and `--colors-bg-default` are not tokens here)
- in every recipe under `theme/recipes/`, `zIndex: 'dropdown'` and `'zIndex.dropdown'` become `popover`, so
  the select and menu lists stack above the Drawer and Dialog (`modal`) they can open inside

It also scans the incoming recipes for color palettes the theme does not ship. Park's alert recipe,
for example, needs blue and orange. A missing palette stops the add and tells you to re-run with
`--with-colors` so the palette is copied in. Keep the palette set deliberate: adding one grows
every consumer's CSS.

`make park-ui-port` re-applies the port to files already in the repo. Run `pnpm format` after an
add, because the barrel files are written unformatted.

## Composing the components

Three things this phase learned the hard way.

**Park leaves many slots unstyled on purpose.** Its recipes style no input, trigger, calendar cell or
close button in several components (the date picker, the color picker, the popover, dialog and drawer
close triggers). Those slots are hosts: render the library's `Input`, `IconButton` or `Button` into them
with `asChild`. The nine reference pages (`apps/preview/src/app/components/*/page.tsx` and
`apps/preview/src/components/reference/*.tsx`) and `apps/preview/src/components/date-picker-calendar.tsx`
hold a working composition of every component.

**Panda extracts styles statically.** A recipe variant or style prop whose value comes from a variable
is not generated in a host app. Pass literal values or a conditional between literals. A wrapper that
forwards a variant has to be added to that recipe's tracked `jsx` names in `packages/ui/panda.config.ts`
with the `track` helper (which keeps the recipe's default name), and
`packages/ui/src/panda-manifest.test.ts` gains a row. A value that is truly free at runtime goes in an
inline `style`.

**Values have types.** A color picker's value is a `Color` and a date picker's a `DateValue`;
`parseColor` and `parseDate` are exported from `@kemo/ui`. Ark reads the real clock for the calendar's
"today" marker with no override, so give a date picker a value when a page must not depend on the day.
