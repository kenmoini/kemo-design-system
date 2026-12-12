'use client'
import { useState, type ReactNode } from 'react'
import { LinkButton } from '../../components/link-button/link-button'
import { SiteLayout } from '../../layouts/site-layout'
import { vocabulary } from './content'
import { SearchField, type SearchBinding } from './search-field'
import type { ForumCategory, ForumChromeProps } from './types'

export type ForumLayoutProps = Pick<
  ForumChromeProps,
  | 'variant'
  | 'logo'
  | 'brand'
  | 'section'
  | 'nav'
  | 'footer'
  | 'year'
  | 'linkComponent'
  | 'indexHref'
  | 'signInHref'
  | 'composerHref'
  | 'searchHref'
  | 'navigate'
> & {
  /** Binds the top bar's search field to the page's own query. */
  search?: SearchBinding
  /** The category the primary action pre-selects. */
  composerCategory?: ForumCategory
  /** Leaves the primary action out (the composer page: it would link to itself). */
  hidePrimary?: boolean
  children: ReactNode
}

/** A search field that sends the visitor to `searchHref(query)` on submit, through `navigate`. */
function NavigatingSearch({
  variant,
  searchHref,
  navigate,
}: {
  variant: ForumChromeProps['variant']
  searchHref: (query: string) => string
  navigate?: (href: string) => void
}) {
  const [value, setValue] = useState('')
  return (
    <SearchField
      variant={variant}
      binding={{
        value,
        onChange: setValue,
        onSubmit: () => {
          const q = value.trim()
          if (!q) return
          if (navigate) navigate(searchHref(q))
          else window.location.assign(searchHref(q))
        },
      }}
    />
  )
}

/** The forum's own page chrome (outside the console shell): top bar, main and footer. */
export function ForumLayout({
  variant,
  logo,
  brand,
  section = 'Community',
  nav,
  footer,
  year,
  linkComponent,
  indexHref,
  signInHref,
  composerHref,
  searchHref,
  navigate,
  search,
  composerCategory,
  hidePrimary,
  children,
}: ForumLayoutProps) {
  let field: ReactNode = null
  if (variant !== 'qa') {
    if (search) field = <SearchField variant={variant} binding={search} />
    else if (searchHref) {
      field = <NavigatingSearch variant={variant} searchHref={searchHref} navigate={navigate} />
    }
  }
  return (
    <SiteLayout
      compact
      logo={logo}
      brand={brand}
      section={section}
      indexHref={indexHref}
      nav={nav}
      navLabel="Forum"
      search={field}
      footer={footer}
      year={year}
      linkComponent={linkComponent}
      // Below `sm` Sign in is in the phone menu's foot, and the bar holds the brand, the primary
      // action and the menu button. With Sign in there too, "New discussion" and "Ask a question"
      // made the row wider than a 375px bar, which only its padding hid (and not where glyphs are
      // wider, as on Linux).
      actions={
        <>
          {signInHref ? (
            <LinkButton
              href={signInHref}
              linkComponent={linkComponent}
              variant="outline"
              size="sm"
              hideBelow="sm"
            >
              Sign in
            </LinkButton>
          ) : null}
          {hidePrimary ? null : (
            <LinkButton
              href={composerHref(composerCategory)}
              linkComponent={linkComponent}
              size="sm"
            >
              {vocabulary[variant].primary}
            </LinkButton>
          )}
        </>
      }
      menuActions={
        signInHref ? (
          <LinkButton href={signInHref} linkComponent={linkComponent} variant="outline">
            Sign in
          </LinkButton>
        ) : undefined
      }
    >
      {children}
    </SiteLayout>
  )
}
