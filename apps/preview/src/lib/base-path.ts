// Next prefixes the base path onto links and router paths, but not onto plain `src` attributes, so
// static asset paths in `public/` go through this. It is the one place in src/ that reads the base
// path. Next inlines `process.env.NEXT_PUBLIC_*` at build time only when it is written as this exact
// member expression, so do not destructure it or look it up by a computed key.
export function withBasePath(path: string): string {
  return `${process.env.NEXT_PUBLIC_BASE_PATH ?? ''}${path}`
}
