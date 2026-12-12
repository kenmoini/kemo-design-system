# Changelog

## 0.1.0

The first published version. The package was renamed from `@kemo/ui`, a name that was never
published.

It contains:

- The main entry, `@kenmoini/ui`, as TypeScript source: the Park UI components with the theme, the
  shared components and form fields, the `AppShell` and `SiteLayout` layouts, the dashboard widgets,
  the page families (auth, status, console, Access, Deployments, blog, forum, About, Contact and
  Careers) and their helpers.
- Panda's modules generated from the library's config: `@kenmoini/ui/css`, `/jsx`, `/patterns`,
  `/recipes`, `/tokens`, `/helpers` and `/types`.
- The design-system manifest an app's Panda config loads with `designSystem: '@kenmoini/ui'`:
  `dist/panda/lib.json`, the preset and the build info (`@kenmoini/ui/panda/*`).

Test files, test set-up and test fixtures are not in the package. The peers are `react` and
`react-dom` 19 or later, and `@pandacss/dev`, `@pandacss/preset-base` and `@pandacss/preset-panda`
`^2.5.0`.
