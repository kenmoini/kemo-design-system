import { useId, type ReactNode } from 'react'
import { css } from '../../../styled-system/css'
import { Box } from '../../../styled-system/jsx'
import { HostLink } from '../../components/host-link/host-link'
import type { LinkComponent } from '../../lib/link-component'
import type { SiteFooterGroup, SiteNavItem } from './site-layout'
import { SITE_MAX_W } from './site-max-w'

// A ring that resolves: the layout's `colorPalette.default` ring does not.
const ring = {
  outline: '2px solid',
  outlineColor: 'fg.default',
  outlineOffset: '2px',
} as const
const brandLink = css({
  display: 'flex',
  alignItems: 'center',
  gap: '2',
  textStyle: 'sm',
  fontWeight: 'semibold',
  color: 'fg.default',
  textDecoration: 'none',
  rounded: 'l1',
  w: 'fit-content',
  _focusVisible: ring,
})
const footLink = css({
  color: 'fg.muted',
  textDecoration: 'none',
  rounded: 'l1',
  _hover: { color: 'fg.default', textDecoration: 'underline' },
  _focusVisible: ring,
  '&[aria-current=page]': { color: 'fg.default', fontWeight: 'medium' },
})
const list = css({
  listStyle: 'none',
  m: '0',
  p: '0',
  display: 'flex',
  flexDirection: 'column',
  gap: '2',
})

export type SiteFooterProps = {
  logo?: ReactNode
  brand: string
  indexHref: string
  /** Groups that have links; the layout filters the others out. */
  groups: SiteFooterGroup[]
  tagline?: string
  legal?: SiteNavItem[]
  footer?: ReactNode
  year?: number
  dark: boolean
  contained: boolean
  linkComponent?: LinkComponent
}

function FootLink({ item, linkComponent }: { item: SiteNavItem; linkComponent?: LinkComponent }) {
  return (
    <HostLink
      as={linkComponent}
      href={item.href}
      className={footLink}
      aria-current={item.current ? 'page' : undefined}
    >
      {item.label}
    </HostLink>
  )
}

/**
 * The columned footer: brand and tagline, link groups in one "Footer" navigation, and a base row.
 * The group titles are not headings, so the page's outline stays an `h1` and its sections' `h2`s;
 * each labels its list.
 */
export function SiteFooter({
  logo,
  brand,
  indexHref,
  groups,
  tagline,
  legal,
  footer,
  year,
  dark,
  contained,
  linkComponent,
}: SiteFooterProps) {
  const id = useId()
  return (
    <Box
      as="footer"
      className={dark ? 'dark' : undefined}
      bg={dark ? 'nightfall' : undefined}
      borderTopWidth={dark ? undefined : '1px'}
      borderColor="border"
      textStyle="sm"
      color="fg.subtle"
    >
      <Box
        maxW={contained ? SITE_MAX_W : undefined}
        mx={contained ? 'auto' : undefined}
        px={{ base: '4', md: '7' }}
        pt={{ base: '8', md: '10' }}
        pb={{ base: '5', md: '6' }}
        display="flex"
        flexDirection="column"
        gap={{ base: '5', md: '6' }}
      >
        <Box
          display="flex"
          flexDirection={{ base: 'column', md: 'row' }}
          gap={{ base: '5', md: '8' }}
        >
          <Box display="flex" flexDirection="column" gap="2" flex={{ md: '0 0 36%' }}>
            <HostLink as={linkComponent} href={indexHref} className={brandLink}>
              {logo}
              <Box as="span">{brand}</Box>
            </HostLink>
            {tagline ? <Box color="fg.muted">{tagline}</Box> : null}
          </Box>
          <Box
            as="nav"
            aria-label="Footer"
            flex="1"
            minW="0"
            display="grid"
            gridTemplateColumns={{ base: '1fr 1fr', md: 'none' }}
            gridAutoFlow={{ md: 'column' }}
            gridAutoColumns={{ md: 'minmax(0, 1fr)' }}
            columnGap="4"
            rowGap="5"
          >
            {groups.map((group, i) => (
              <Box key={`${i}:${group.title}`} display="flex" flexDirection="column" gap="2">
                <Box id={`${id}-${i}`} fontWeight="semibold" color="fg.default">
                  {group.title}
                </Box>
                <ul aria-labelledby={`${id}-${i}`} className={list}>
                  {group.links.map((item, j) => (
                    <li key={`${j}:${item.href}`}>
                      <FootLink item={item} linkComponent={linkComponent} />
                    </li>
                  ))}
                </ul>
              </Box>
            ))}
          </Box>
        </Box>
        <Box
          borderTopWidth="1px"
          borderColor="border"
          pt="4"
          display="flex"
          flexDirection={{ base: 'column', sm: 'row' }}
          justifyContent="space-between"
          gap={{ base: '1', sm: '4' }}
        >
          <Box display="flex" flexWrap="wrap" gap="4">
            {/* Without `year`, a page rendered in one year and hydrated in the next differs here. */}
            <Box suppressHydrationWarning>
              © {year ?? new Date().getFullYear()} {brand}
            </Box>
            {footer ? <Box>{footer}</Box> : null}
          </Box>
          {legal && legal.length > 0 ? (
            <ul
              aria-label="Legal"
              className={css({ listStyle: 'none', m: '0', p: '0', display: 'flex', gap: '4' })}
            >
              {legal.map((item, j) => (
                <li key={`${j}:${item.href}`}>
                  <FootLink item={item} linkComponent={linkComponent} />
                </li>
              ))}
            </ul>
          ) : null}
        </Box>
      </Box>
    </Box>
  )
}
