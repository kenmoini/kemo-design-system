import type { ReactNode } from 'react'
import { css } from '../../../styled-system/css'
import { Box } from '../../../styled-system/jsx'
import { HostLink } from '../../components/host-link/host-link'
import type { LinkComponent } from '../../lib/link-component'
import { SkipLink } from '../app-shell/skip-link'
import { SiteFooter } from './site-footer'
import { SiteHeader } from './site-header'
import { SITE_MAX_W } from './site-max-w'
import { SiteMenu } from './site-menu'

export type SiteNavItem = { label: string; href: string; current?: boolean }
export type SiteFooterGroup = { title: string; links: SiteNavItem[] }

export type SiteLayoutProps = {
  logo?: ReactNode
  brand: string
  /** The label after the brand ("/ section"); not rendered without it. */
  section?: string
  indexHref: string
  nav?: SiteNavItem[]
  /** The accessible name of the top bar's navigation. */
  navLabel: string
  /** Rendered after the nav, in a box hidden below `md`. */
  search?: ReactNode
  /** Rendered after the spacer, at the end of the top bar. */
  actions?: ReactNode
  /** `base` shows `actions` at every width; `md` hides them below `md` (repeat them in `menuActions`). */
  actionsFrom?: 'base' | 'md'
  /** The foot of the phone menu, stacked full width; the menu button needs `nav` items or this. */
  menuActions?: ReactNode
  footer?: ReactNode
  /**
   * Link groups for a columned footer: the brand and `tagline`, the groups (titled lists in one
   * "Footer" navigation), and a base row. Groups without links are skipped; with none left the
   * footer is the one row.
   */
  footerNav?: SiteFooterGroup[]
  /** The line under the brand in the columned footer. */
  tagline?: string
  /** The legal links, a list at the end of the columned footer's base row. */
  legal?: SiteNavItem[]
  /** `dark` forces the columned footer dark in both themes, over the `nightfall` colour. */
  footerTone?: 'plain' | 'dark'
  /** Pins the footer's year, so a page rendered in one year and hydrated in the next agrees. */
  year?: number
  linkComponent?: LinkComponent
  /** Tightens the top bar below `md` and hides the section label below `sm`. */
  compact?: boolean
  /**
   * `static` is the bar in the flow. `sticky` pins it to the top, with a shadow once the page
   * scrolls. `overlay` pins it too and starts `main` under it: the bar is clear (no background or
   * border, forced dark) while the first `SiteHeroEnd` in `main` is below it, and solid otherwise.
   * Ignored when `content` is `fill`.
   */
  header?: 'static' | 'sticky' | 'overlay'
  /** Centres the rows of the header and the footer at 72rem, with the same gutters. */
  contained?: boolean
  /** `fill` is a viewport-high column whose main scrolls inside itself, with no footer. */
  content?: 'page' | 'fill'
  children: ReactNode
}

const brandLink = css({
  display: 'flex',
  alignItems: 'center',
  gap: '2',
  textStyle: 'sm',
  color: 'fg.default',
  textDecoration: 'none',
  rounded: 'l1',
  _focusVisible: {
    outline: '2px solid',
    outlineColor: 'colorPalette.default',
    outlineOffset: '2px',
  },
})
const navLink = css({
  textStyle: 'sm',
  color: 'fg.muted',
  textDecoration: 'none',
  _hover: { color: 'fg.default' },
  _focusVisible: {
    outline: '2px solid',
    outlineColor: 'colorPalette.default',
    outlineOffset: '2px',
  },
  '&[aria-current=page]': { color: 'fg.default', fontWeight: 'medium' },
})
// Under a pinned bar, `main` and an element in it reached by a hash scroll to just below the bar.
const underBar = css({ scrollMarginTop: '14', '& :target': { scrollMarginTop: '14' } })
// How far a pinned bar reaches over `main`'s top; a hero adds it to its top padding.
const overBar = css({ '--site-header-offset': '{sizes.14}' })
const besideBar = css({ '--site-header-offset': '0px' })

/**
 * Marks the end of a hero's content for `SiteLayout`'s `overlay` header: the bar is clear while this
 * is below it. A hero renders it after its content (below its buttons, above its bottom padding).
 */
export function SiteHeroEnd() {
  return <Box as="span" display="block" h="0" aria-hidden="true" data-site-hero-end="" />
}

/** The page chrome of a site outside the console shell: skip link, top bar, main and footer. */
export function SiteLayout({
  logo,
  brand,
  section,
  indexHref,
  nav,
  navLabel,
  search,
  actions,
  actionsFrom = 'base',
  menuActions,
  footer,
  footerNav,
  tagline,
  legal,
  footerTone = 'plain',
  year,
  linkComponent,
  compact = false,
  header: headerMode = 'static',
  contained = false,
  content = 'page',
  children,
}: SiteLayoutProps) {
  const fill = content === 'fill'
  const mode = fill ? 'static' : headerMode
  const hasMenu = Boolean((nav && nav.length > 0) || menuActions)
  const sectionLabel = section ? (
    compact ? (
      <Box as="span" color="fg.subtle" display={{ base: 'none', sm: 'inline' }}>
        / {section}
      </Box>
    ) : (
      <Box as="span" color="fg.subtle">
        / {section}
      </Box>
    )
  ) : null
  const header = (
    <>
      <SkipLink href="#main">Skip to content</SkipLink>
      <HostLink as={linkComponent} href={indexHref} className={brandLink}>
        {logo}
        <Box as="span" fontWeight="semibold">
          {brand}
        </Box>
        {sectionLabel}
      </HostLink>
      {nav && nav.length > 0 ? (
        <Box as="nav" aria-label={navLabel} display={{ base: 'none', md: 'flex' }} gap="4">
          {nav.map((item, i) => (
            <HostLink
              // Position and href together: two items may share an href.
              key={`${i}:${item.href}`}
              as={linkComponent}
              href={item.href}
              className={navLink}
              aria-current={item.current ? 'page' : undefined}
            >
              {item.label}
            </HostLink>
          ))}
        </Box>
      ) : null}
      {search ? <Box display={{ base: 'none', md: 'block' }}>{search}</Box> : null}
      <Box flex="1" />
      {actions ? (
        actionsFrom === 'md' ? (
          <Box data-actions-from="md" display={{ base: 'none', md: 'flex' }} alignItems="center">
            {actions}
          </Box>
        ) : (
          actions
        )
      ) : null}
      {hasMenu ? (
        <SiteMenu
          nav={nav ?? []}
          navLabel={navLabel}
          menuActions={menuActions}
          linkComponent={linkComponent}
        />
      ) : null}
    </>
  )
  const groups = (footerNav ?? []).filter((group) => group.links.length > 0)
  const footerRow = (
    <>
      <Box>{footer ?? null}</Box>
      {/* Without `year`, a page rendered in one year and hydrated in the next differs here. */}
      <Box suppressHydrationWarning>
        © {year ?? new Date().getFullYear()} {brand}
      </Box>
    </>
  )
  return (
    <Box
      bg="canvas"
      display="flex"
      flexDirection="column"
      h={fill ? '100dvh' : undefined}
      minH={fill ? undefined : '100dvh'}
      className={mode === 'overlay' ? overBar : besideBar}
    >
      <SiteHeader mode={mode} compact={compact} contained={contained}>
        {header}
      </SiteHeader>
      {fill ? (
        <Box
          as="main"
          id="main"
          tabIndex={-1}
          outline="none"
          flex="1"
          minH="0"
          display="flex"
          flexDirection="column"
          overflow="hidden"
        >
          {children}
        </Box>
      ) : (
        <Box
          as="main"
          id="main"
          tabIndex={-1}
          outline="none"
          flex="1"
          className={mode === 'static' ? undefined : underBar}
        >
          {children}
        </Box>
      )}
      {fill ? null : groups.length > 0 ? (
        <SiteFooter
          logo={logo}
          brand={brand}
          indexHref={indexHref}
          groups={groups}
          tagline={tagline}
          legal={legal}
          footer={footer}
          year={year}
          dark={footerTone === 'dark'}
          contained={contained}
          linkComponent={linkComponent}
        />
      ) : contained ? (
        <Box as="footer" borderTopWidth="1px" borderColor="border" textStyle="xs" color="fg.subtle">
          <Box
            maxW={SITE_MAX_W}
            mx="auto"
            px={{ base: '4', md: '7' }}
            py="4"
            display="flex"
            justifyContent="space-between"
            gap="4"
          >
            {footerRow}
          </Box>
        </Box>
      ) : (
        <Box
          as="footer"
          borderTopWidth="1px"
          borderColor="border"
          px={{ base: '4', md: '7' }}
          py="4"
          display="flex"
          justifyContent="space-between"
          gap="4"
          textStyle="xs"
          color="fg.subtle"
        >
          {footerRow}
        </Box>
      )}
    </Box>
  )
}

/** What a page takes to render the site chrome the same way everywhere: everything but the page. */
export type SiteChrome = Pick<
  SiteLayoutProps,
  | 'logo'
  | 'brand'
  | 'indexHref'
  | 'nav'
  | 'navLabel'
  | 'actions'
  | 'actionsFrom'
  | 'menuActions'
  | 'footerNav'
  | 'tagline'
  | 'legal'
  | 'footerTone'
  | 'contained'
  | 'year'
  | 'linkComponent'
>
