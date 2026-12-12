# Adding Park UI components

Screenshots: [component pages](gallery/README.md#component-pages).

Components are copied from Park UI's public registry into `packages/ui/src/components/ui` and owned
in-repo.

```sh
make park-ui-add COMPONENTS="dialog menu"
pnpm format
```

The target runs `node scripts/park-ui/sync.mjs add dialog menu` followed by `panda codegen` in
`@kenmoini/ui`. It needs network access. `pnpm park-ui init|add <ids...> [--force] [--with-colors]|port`
exposes the script directly. Existing files that differ from the registry are skipped unless you
pass `--force`.

`--force` overwrites the requested items' files where they differ from the registry. The port
still runs, but any other local edit to a Park file is lost, so check `git diff` after a forced run.
`packages/ui/src/theme/tokens/fonts.ts` (DM Sans) and `packages/ui/src/theme/radii.ts` (XS radii)
are ours even though they sit at Park theme paths. Park's `__init` does not ship them today; if it
ever does, `pnpm park-ui init --force` will overwrite them.

`init` and `add` print a line such as `note      card needs packages: @ark-ui/react, react` for
each registry item with npm dependencies. The script does not install them: add any that
`packages/ui/package.json` does not already list with `pnpm --filter @kenmoini/ui add <pkg>`.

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
- the slider, rating group and radio card recipes draw a disabled state with upstream's own rule
  (`_disabled: { layerStyle: 'disabled' }`, as the accordion and combobox recipes have it), on the part
  that carries `data-disabled` and holds the rest of the control, so it dims once: the slider's root,
  the rating group's control (Zag marks no root) and each radio card. Park drew none, so a disabled one
  looked enabled. A disabled `FileUpload` still draws no disabled drop zone (known issue K22)
- the rating group's empty stars use `gray.8`, the palette's strong border step (Park's `gray.subtle.bg`
  is a surface tone at 6% alpha, which all but disappears on a card)
- the theme's `invalid` condition (`theme/conditions.ts`) drops `:user-invalid`, leaving
  `&:is([data-invalid], [aria-invalid=true])`. The house forms validate on Send and mark a field in
  error with those attributes. The browser's `:user-invalid` turned a required or typed field (an
  email or url input) red as soon as it was edited and left, before Send and with no message,
  `noValidate` or not

After every sync the script checks what the transforms left, from two tables in
`scripts/park-ui/port.mjs`. `PORT_ABSENT` is Park's text that a transform rewrites, which no ported
file may still hold (`zIndex: 'dropdown'`, `colorPalette.focusRing`, an animation naming `fadeIn`, a
quoted `'colorPalette.solid'`, `ringOffsetColor`, `@/components/ui`, `objectFit={`, `:user-invalid`,
`:invalid`, `_userInvalid` (Panda's own condition for that pseudo-class), `_outOfRange` and
`:out-of-range` (the browser marks a number or date input holding a value outside its min or max
the same way, before Send) and the rest).
`PORT_REQUIRED` is the text a transform adds, which its file must hold, because a transform that adds
something leaves nothing wrong to find when it stops matching (`forwardProps: ['orientation']` in
`slider.tsx`, `compoundVariants` in `skeleton.ts`, `'PasswordInput'` in `input.ts`, the disabled rule in
the three recipes above, the empty star's colour in `rating-group.ts`, the whole `invalid` condition in
`conditions.ts`, so that Park changing that line, or dropping it for Panda's own
`&:is(:invalid, [data-invalid], [aria-invalid=true])`, fails the sync). A transform that stops matching after an upstream change then fails the sync
with the transform's name, instead of passing every check. A new transform adds its row to one table.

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
hold a working composition of every component. Their style props and colour palettes are literal,
with one exception: a row that loops over a recipe's variants or sizes (`variant={variant}`) renders in
the preview because the preview's Panda config pre-generates every recipe variant
(`staticCss: { recipes: '*' }`). When you copy such a row, write the variant you use literally, or set
the same `staticCss` in your app.

**Panda extracts styles statically.** A recipe variant or style prop whose value comes from a variable
is not generated in a host app. Pass literal values or a conditional between literals. A wrapper that
forwards a variant has to be added to that recipe's tracked `jsx` names in `packages/ui/panda.config.ts`
with the `track` helper (which keeps the recipe's default name), and
`packages/ui/src/panda-manifest.test.ts` gains a row. A value that is truly free at runtime goes in an
inline `style`.

**Values have types.** A color picker's value is a `Color` and a date picker's a `DateValue`.
`parseColor` and `parseDate` make them, and the two types are exported beside them from `@kenmoini/ui`,
so a host's state (`useState<Color>`, a `DateValue[]`) needs nothing from `@ark-ui/react`. Ark reads
the real clock for the calendar's "today" marker with no override, so give a date picker a value when
a page must not depend on the day.

**`FileUpload` as a form field.** `FileField` (`components/forms/file-field.tsx`) composes it over
Ark's `useFileUpload` and Park's `RootProvider`, with `acceptedFiles` controlled by the field's
`value`, and learned what the parts do not say. Zag judges a drop or a pick against that list and
reports it through two callbacks in the same task, `onFileAccept` with the next list (only when it
changed) and `onFileReject` with the refused files (only when that list changed): gather both and
settle once in a microtask, as the Settings picture field does, then call `clearRejectedFiles()` so
the same refused file is reported next time. At `maxFiles` 1 an accepted file replaces the chosen one,
two or more usable files at once are all refused as `TOO_MANY_FILES`, and a file equal to a chosen one
(name, size and type) comes back as `FILE_EXISTS`, which is no refusal to a visitor; with more than 1,
a drop or a pick that would pass the limit is refused whole. Zag takes drops only on the `Dropzone`,
and its document guard lets a drop inside the root through, so the browser would open a file dropped
on a chosen file's row: the root handles `dragover` and `drop` and passes the drop's `dataTransfer` to
`setClipboardFiles()`, which sends the same event as the picker. The recipe's zone has a large
`minHeight` and a 2px border; a utility border colour on it beats the recipe's dragging colour, so
that is restated. `ItemSizeText` says "184 kB" but "13 byte" below 1 kB, so the field writes "13 B"
there. In Chromium a scripted `DataTransfer` item has no file-system entry, and the `Dropzone` reads
entries, so a scripted drop on the zone brings no file (a scripted drop on a row does): test the zone
through the hidden input.
