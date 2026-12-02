import type { ComponentPropsWithRef, ComponentType } from 'react'

/**
 * A link component a host can inject (e.g. Next's `Link`); the pages default to Park's `Link`.
 * Must forward rest props and ref to the rendered anchor (Next's Link does): the library passes
 * `className`, `aria-current`, event handlers and a ref through it.
 */
export type LinkComponent = ComponentType<
  Omit<ComponentPropsWithRef<'a'>, 'href'> & { href: string }
>
