# Consuming @kenmoini/ui from another app

`@kenmoini/ui` is released from this repository to npm and to GitHub Packages (see
[Releasing](releasing.md)). Its main entry is TypeScript source, not compiled JavaScript, and its
components are styled through Panda CSS, so an app needs a bundler that compiles the package and Panda
set up with the package as its design system. A compiled build, usable without Panda and with any
bundler, is planned as a later piece of work.

The path this guide describes is a Next.js app with Panda, and it is checked: the app in
`scripts/release/fixture` is this guide's app, and every file of it is shown below (the fixture's
copies add comments about the check). A test holds each file to its block here, line for line,
with blank lines, indentation and comments aside, and the `@kenmoini/ui` range to the package's
version (`scripts/release/consumer-check.test.mjs`). The consumer check (`make release-check`,
CI's `consumer` job and the release workflow) installs the packed tarball into a copy of it outside
the repository, then runs `panda codegen`, `panda cssgen`, `next typegen`, `tsc` and `next build`
there (see Testing in [Development](development.md)). Two steps here are not in the fixture, which
installs a local tarball and loads no font: the GitHub Packages configuration and the font. The
check installs the newest versions the fixture's ranges allow; on 2026-12-11 that was Next.js
16.5.1, Panda 2.7.0 and TypeScript 5.9.3, with pnpm 12.4. The steps use pnpm, as the check does;
npm and Yarn are not checked.

## 1. Install

### From npm

No configuration and no token. Write the app's `package.json` with the fixture's dependencies and
ranges, which are the ones the consumer check installs:

```json
{
  "name": "kenmoini-ui-consumer",
  "private": true,
  "scripts": {
    "dev": "panda codegen && next dev",
    "build": "panda codegen && next build",
    "typecheck": "panda codegen && next typegen && tsc --noEmit"
  },
  "dependencies": {
    "@kenmoini/ui": "^0.1.0",
    "next": "^16.4.5",
    "react": "^19.3.1",
    "react-dom": "^19.3.1"
  },
  "devDependencies": {
    "@pandacss/dev": "^2.5.0",
    "@pandacss/preset-base": "^2.5.0",
    "@pandacss/preset-panda": "^2.5.0",
    "@types/node": "^24.19.2",
    "@types/react": "^19.3.0",
    "@types/react-dom": "^19.3.0",
    "typescript": "~5.9.3"
  }
}
```

Keep the `typescript` and `@types/node` ranges. On 2026-12-12 the registry's latest versions were
TypeScript 7.0.2 and `@types/node` 26.6.12, which `pnpm add typescript @types/node` would install.
TypeScript 7's main export is no longer the compiler API (its package's `"."` export is
`./lib/version.cjs`), and nothing in this repository has run the library's source under TypeScript 7
or with `@types/node` 26.

The package's peers are `react` and `react-dom` 19 or later, and `@pandacss/dev`,
`@pandacss/preset-base` and `@pandacss/preset-panda` `^2.5.0`. The two presets are peers because the
package's Panda preset names them and Panda resolves them from the app's folder. `@types/node` is
there because without it `next build` installs it in the middle of the build, and that build can
fail.

Before installing, write `pnpm-workspace.yaml` beside it. pnpm 12 refuses to install while a
dependency's build script is neither allowed nor denied, and Panda depends on `@parcel/watcher`,
which has one; denying it works, because its prebuilt binary comes in a package of its own. The file
also makes the app's folder a workspace of its own; an app that is already part of a pnpm workspace
adds the key to that workspace's file instead.

```yaml
# pnpm-workspace.yaml
allowBuilds:
  '@parcel/watcher': false
```

Then install:

```sh
pnpm install
```

With npm, run `npm install` with the same `package.json` (npm does not read `pnpm-workspace.yaml`);
with Yarn, `yarn install`. Neither is checked.

A version is installable from npm once the owner has approved it there (releases are staged first);
GitHub Packages has it as soon as its release has run.

### From GitHub Packages

GitHub Packages needs a token for every install, even of a public package. Outside GitHub Actions
that is a personal access token (classic), the only kind of personal token GitHub Packages accepts,
with the `read:packages` scope (GitHub's documentation). Until the owner has made the package public,
only accounts with access to it can install it.

1. Point the `@kenmoini` scope at GitHub Packages in the app's `.npmrc`. This line holds no secret and
   can be committed:

   ```ini
   @kenmoini:registry=https://npm.pkg.github.com
   ```

2. Give the token in your user configuration, never in a file the repository holds. pnpm does not
   expand `${…}` in a repository's `.npmrc` (since 10.34.2 and 11.5.3, pnpm's blog): a
   `_authToken=${VAR}` line there sends no token at all (checked with pnpm 12.4.2 against a local
   stand-in registry: no `Authorization` header). In your user `~/.npmrc` it is expanded, by pnpm and
   by npm:

   ```ini
   //npm.pkg.github.com/:_authToken=${GITHUB_PACKAGES_TOKEN}
   ```

   with `GITHUB_PACKAGES_TOKEN` set in your shell. Then install as from npm.

3. In GitHub Actions, `actions/setup-node` with `registry-url: https://npm.pkg.github.com` writes such
   a user-level `.npmrc` (in the runner's temporary folder, pointed at by `NPM_CONFIG_USERCONFIG`)
   with the token read from `NODE_AUTH_TOKEN`, and a scope line for the repository's owner; in a
   repository of another owner, set its `scope` input to `@kenmoini`. pnpm 12.4.2 reads both lines
   from that file and expands the token (checked locally). Pass the token from a secret on the
   install step: `NODE_AUTH_TOKEN: ${{ secrets.<name> }}`. GitHub's documentation also describes
   giving another repository's workflows access to a package (the package's settings, Manage Actions
   access), so that their `GITHUB_TOKEN` can read it; that was not tried.

4. Yarn 2 and later ignore `.npmrc` (Yarn's migration guide). Their `.yarnrc.yml` takes the scope
   under `npmScopes`, with `npmRegistryServer: https://npm.pkg.github.com` and
   `npmAuthToken: ${GITHUB_PACKAGES_TOKEN}` under `kenmoini`, and expands `${…}` from the environment
   (Yarn's configuration reference). Not checked.

## 2. Panda

Point Panda at the package. No presets are needed: the package's preset carries the theme and the
recipes and names the two Panda presets, which Panda loads from the app's folder. Do not add the
package to `include`.

```ts
// panda.config.ts
import { defineConfig } from '@pandacss/dev'

export default defineConfig({
  designSystem: '@kenmoini/ui',
  include: ['./src/**/*.{ts,tsx}'],
  outdir: 'styled-system',
  jsxFramework: 'react',
})
```

`jsxFramework: 'react'` is what makes Panda extract style props and recipe variants from JSX. The
package's preset carries the same value; stating it keeps the app's config explicit.

Do not set `prefix` or `hash`. The components get their class names at runtime from the package's
own `styled-system`, generated from the library's config, where neither is set. If the app's
options differ, Panda warns with `design_system_option_mismatch` and extracts the library's shipped
source with the app's options, but the components keep the class names they were built with, so they
render unstyled (Panda's own message). When Panda cannot use the package's
`dist/panda/buildinfo.json`, it warns too and extracts the library's shipped source instead, which
works. `panda codegen --max-warnings 0` turns both warnings into failures; the consumer check runs
Panda that way.

Run `panda codegen` before `dev`, `build` and `typecheck`, as the scripts above do. Codegen writes the
app's own `styled-system/`, and that is where `css`, `cva`, `styled`, `Stack` and the other helpers
come from: its `css`, `jsx`, `patterns` and `recipes` modules re-export the matching
`@kenmoini/ui/*` modules. Importing from `@kenmoini/ui/css`, `@kenmoini/ui/jsx`,
`@kenmoini/ui/patterns`, `@kenmoini/ui/recipes` or `@kenmoini/ui/tokens` directly works too; Panda
extracts styles from both import paths.

## 3. PostCSS and the layer order

Panda's PostCSS plugin builds the stylesheet:

```js
// postcss.config.cjs
module.exports = {
  plugins: {
    '@pandacss/dev/postcss': {},
  },
}
```

The global CSS declares Panda's cascade layers in order, and the root layout imports it:

```css
/* src/app/globals.css */
@layer reset, base, tokens, recipes, utilities;
```

## 4. Next.js

The package's main export (`"."`) points at `./src/index.ts`, so Next.js has to compile it:

```ts
// next.config.ts
import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  transpilePackages: ['@kenmoini/ui'],
}

export default nextConfig
```

The fixture's root layout and page, a server component that renders the library's client
components (a layout, a shared form field, a Park component and a page family):

```tsx
// src/app/layout.tsx
import type { ReactNode } from 'react'
import './globals.css'

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  )
}
```

```tsx
// src/app/page.tsx
import { Button, NotFoundPage, SiteLayout, TextField } from '@kenmoini/ui'

export default function Home() {
  return (
    <SiteLayout brand="Consumer" indexHref="/" navLabel="Site">
      <TextField label="Email" name="email" type="email" />
      <Button size="2xl">Subscribe</Button>
      <NotFoundPage />
    </SiteLayout>
  )
}
```

The package declares `sideEffects: false`, so `next build` leaves out the modules a page does not use.
What some page families ask of a Next.js host (a link component, the in-page-link history hand-over)
is in each family's guide.

## 5. TypeScript

Because the entry is source, TypeScript checks the package's `.ts` and `.tsx` files with the app's
own compiler options (`skipLibCheck` skips only `.d.ts` files). The fixture's `tsconfig.json`:

```json
{
  "compilerOptions": {
    "target": "ES2017",
    "lib": ["dom", "dom.iterable", "esnext"],
    "allowJs": true,
    "skipLibCheck": true,
    "strict": true,
    "noEmit": true,
    "esModuleInterop": true,
    "module": "esnext",
    "moduleResolution": "bundler",
    "resolveJsonModule": true,
    "isolatedModules": true,
    "jsx": "react-jsx",
    "incremental": true,
    "plugins": [{ "name": "next" }]
  },
  "include": [
    "next-env.d.ts",
    "**/*.ts",
    "**/*.tsx",
    ".next/types/**/*.ts",
    ".next/dev/types/**/*.ts",
    "**/*.mts"
  ],
  "exclude": ["node_modules"]
}
```

The `typecheck` script runs `next typegen` before `tsc`, so `next-env.d.ts` and the route types exist,
as `next build` writes them before its own type-check.

Measured against the package with TypeScript 5.9.3 (the error counts are in the package's source):

| Option in the app's `tsconfig.json`                               | Result                         |
| ----------------------------------------------------------------- | ------------------------------ |
| `exactOptionalPropertyTypes: true`                                | 275 errors                     |
| `noPropertyAccessFromIndexSignature: true`                        | 55 errors                      |
| `esModuleInterop` and `allowSyntheticDefaultImports` both `false` | 150 errors                     |
| `strict: false`                                                   | 10 errors                      |
| `resolveJsonModule: false`                                        | 1 error                        |
| `module` and `moduleResolution` `nodenext`                        | 40 errors                      |
| `moduleResolution: node10`                                        | the package cannot be resolved |

These pass: `noUncheckedIndexedAccess`, `verbatimModuleSyntax`, `noImplicitOverride`,
`noUnusedLocals`, `noUnusedParameters`, `noImplicitReturns`, `noFallthroughCasesInSwitch`,
`erasableSyntaxOnly`, `noUncheckedSideEffectImports`, `jsx: preserve`, `module: preserve` and
`target: ES2015`. The app's options apply to the package's source for as long as its entry is source.
The check ran TypeScript 5.9.3, the fixture's `~5.9.3`; TypeScript 7 is unchecked (see Install).

## 6. Fonts (optional)

This step is not part of the fixture, whose text falls back to the system font. The `fonts.body` and
`fonts.heading` tokens are `var(--font-dm-sans, 'DM Sans'), ui-sans-serif, system-ui, sans-serif`. In
Next.js use `next/font/google` (`DM_Sans` with `variable: '--font-dm-sans'`) and put its class on
`<html>`, as the preview's root layout does. Elsewhere, a Google Fonts `<link>` or
`@fontsource/dm-sans` registers the family as `DM Sans`, which the tokens pick up without the
variable. `@fontsource-variable/dm-sans` registers `DM Sans Variable` instead, so with it set
`--font-dm-sans: 'DM Sans Variable'`. If no DM Sans is loaded, text falls back to
`ui-sans-serif, system-ui, sans-serif`. `next build` downloads a `next/font/google` font, so it then
needs network access.

## 7. What Panda extracts

The preset also carries a `jsxMatchTag` rule, `{ from: 'recharts', ignore: true }`, that stops Panda
treating Recharts props as style props. `jsxMatchTag` replaces rather than merges, so an app that
defines its own `jsxMatchTag` must include that rule in it.

Panda's `jsx` tracking covers the Park components by name, and the library extends it where its own
components forward variants: the button recipe also tracks `LinkButton` and `ActionButton`, the dialog
recipe tracks `EntityDialog`, the input recipe tracks `TextField` and `PasswordField` (which forwards
to `PasswordInput`, styled by the input recipe), and the textarea recipe tracks `TextareaField`. So
the `variant` and `size` your code passes literally to any of them are extracted. `SearchField`,
`FilterChips`, `UserAvatar` and `StatusBadge` pass the Park components literal values only, and
`EntityDialog` records every dialog size it can render, so the library's manifest covers every
variant they can render. A variant your own code passes as a runtime value (`size={size}`) is still
not extracted: write a conditional between literal values instead, or add
`staticCss: { recipes: '*' }` to the app config to pre-generate every recipe variant; the preview
does, for its component pages.

## Other bundlers and frameworks

Not checked by anything in this repository. The package's source has to be compiled by the app's
bundler, as `transpilePackages` does in Next.js: make sure the bundler transpiles TypeScript and TSX
from `@kenmoini/ui` instead of treating the package as prebuilt JavaScript, and that Panda's PostCSS
plugin and the layer order are in place. Whether a given bundler or framework works with the package
as it is today is unverified. The compiled build planned for later is meant for them, and a static
distribution (the stylesheet in parts and copyable HTML) is planned after it.

## Inside this workspace

An app under `apps/` or `packages/` depends on the package as `apps/preview` does:
`"@kenmoini/ui": "workspace:*"`, with `@pandacss/dev`, `@pandacss/preset-base` and
`@pandacss/preset-panda` (`^2.5.0`) as dev dependencies. The Panda, PostCSS, transpile, TypeScript
and font steps are the same; the preview runs `panda codegen` in its `predev`, `prebuild` and
`pretypecheck` scripts. Its `panda codegen` reads the package's manifest
(`packages/ui/dist/panda/lib.json`), which `pnpm --filter @kenmoini/ui --fail-if-no-match lib` builds
(`make install` runs it); see [Development](development.md).
