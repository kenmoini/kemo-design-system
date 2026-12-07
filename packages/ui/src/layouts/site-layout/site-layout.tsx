import type { ReactNode } from 'react'
import { css } from '../../../styled-system/css'
import { Box } from '../../../styled-system/jsx'
import { HostLink } from '../../components/host-link/host-link'
import type { LinkComponent } from '../../lib/link-component'
import { SkipLink } from '../app-shell/skip-link'
import { SiteMenu } from './site-menu'

export type SiteNavItem = { label: string; href: string; current?: boolean }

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
  /** Pins the footer's year, so a page rendered in one year and hydrated in the next agrees. */
  year?: number
  linkComponent?: LinkComponent
  /** Tightens the top bar below `md` and hides the section label below `sm`. */
  compact?: boolean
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
  year,
  linkComponent,
  compact = false,
  content = 'page',
  children,
}: SiteLayoutProps) {
  const fill = content === 'fill'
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
  return (
    <Box
      bg="canvas"
      display="flex"
      flexDirection="column"
      h={fill ? '100dvh' : undefined}
      minH={fill ? undefined : '100dvh'}
    >
      <Box
        as="header"
        h="14"
        bg="gray.surface.bg"
        borderBottomWidth="1px"
        borderColor="border"
        display="flex"
        alignItems="center"
        // Compact: below `md` the gaps tighten and below `sm` the section label goes, so the brand
        // and the actions fit a 375px screen.
        gap={compact ? { base: '3', md: '6' } : '6'}
        px={{ base: '4', md: '7' }}
      >
        {header}
      </Box>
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
        <Box as="main" id="main" tabIndex={-1} outline="none" flex="1">
          {children}
        </Box>
      )}
      {fill ? null : (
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
          <Box>{footer ?? null}</Box>
          {/* Without `year`, a page rendered in one year and hydrated in the next differs here. */}
          <Box suppressHydrationWarning>
            © {year ?? new Date().getFullYear()} {brand}
          </Box>
        </Box>
      )}
    </Box>
  )
}
