# @kenmoini/ui

A React component library for apps styled with [Panda CSS](https://panda-css.com): the
[Park UI](https://park-ui.com) components (Ark UI headless components styled with Panda recipes) with
a fixed theme, and what is built from them: shared components, form fields, two layouts (`AppShell`
and `SiteLayout`), dashboard widgets and whole page families (auth, status and console pages, Access,
Deployments, blog, forum, About, Contact and Careers). The preview at
https://kenmoini.github.io/kemo-design-system/ shows the components and the pages.

## Install

```sh
npm install @kenmoini/ui react react-dom
npm install --save-dev @pandacss/dev @pandacss/preset-base @pandacss/preset-panda
```

The peers are `react` and `react-dom` 19 or later, and `@pandacss/dev`, `@pandacss/preset-base` and
`@pandacss/preset-panda` `^2.5.0`. The app's Panda config names the package as its design system
(`designSystem: '@kenmoini/ui'`). These lines install the newest versions; the consuming guide below
gives the ranges the package is checked with, among them `typescript` `~5.9.3` and `@types/node`
`^24.19.2`.

The main entry is TypeScript source for now (`"."` points at `src/index.ts`), not compiled
JavaScript, so the app's bundler must transpile the package: in Next.js, with
`transpilePackages: ['@kenmoini/ui']`.

[Consuming @kenmoini/ui](https://github.com/kenmoini/kemo-design-system/blob/main/docs/consuming.md)
in the repository walks through installing it from npm or GitHub Packages and wiring it into an app:
Panda, PostCSS, transpiling, the TypeScript options and the font.

## Licence

MIT. See [LICENSE](https://github.com/kenmoini/kemo-design-system/blob/main/LICENSE).
