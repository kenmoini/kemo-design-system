'use client'
import { LinkButton, type SiteChrome } from '@kenmoini/ui'
import NextLink from 'next/link'
import { BrandMark } from '@/components/brand-mark'
import { useCurrentPath } from '@/lib/current-path'

// The preview's company site: the chrome the About, Contact and Careers pages share (and Pricing
// after them). Its nav and footer list only pages that exist; each later family adds its own entries.

const nav = [
  { label: 'About', href: '/about' },
  { label: 'Blog', href: '/blog' },
  { label: 'Community', href: '/forum' },
  { label: 'Contact', href: '/contact' },
  { label: 'Careers', href: '/careers' },
]

const footerNav = [
  {
    title: 'Product',
    links: [
      { label: 'Console', href: '/dashboard' },
      { label: 'Components', href: '/components' },
    ],
  },
  {
    title: 'Company',
    links: [
      { label: 'About', href: '/about' },
      { label: 'Blog', href: '/blog' },
      { label: 'Careers', href: '/careers' },
    ],
  },
  {
    title: 'Support',
    links: [
      { label: 'Contact', href: '/contact' },
      { label: 'FAQ', href: '/faq' },
      { label: 'Community', href: '/forum' },
    ],
  },
]

const legal = [
  { label: 'Privacy', href: '#privacy' },
  { label: 'Terms', href: '#terms' },
]

/** Whether `pathname` is `href` or a page under it: `/contact/self-service` is within `/contact`. */
function isWithin(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`)
}

/** The company site's `SiteLayout` props, with the current section's nav link marked. */
export function useSiteChrome(): SiteChrome {
  const pathname = useCurrentPath()
  return {
    logo: <BrandMark letter="K" tone="current" />,
    brand: 'Kemo',
    indexHref: '/',
    navLabel: 'Site',
    nav: nav.map((item) => ({ ...item, current: isWithin(pathname, item.href) })),
    actions: (
      <LinkButton href="/login" linkComponent={NextLink} variant="outline" size="sm">
        Sign in
      </LinkButton>
    ),
    actionsFrom: 'md',
    menuActions: (
      <>
        <LinkButton href="/careers" linkComponent={NextLink} variant="solid">
          See open roles
        </LinkButton>
        <LinkButton href="/login" linkComponent={NextLink} variant="outline">
          Sign in
        </LinkButton>
      </>
    ),
    footerNav,
    tagline: 'Calm deployments for teams that run their own services.',
    legal,
    footerTone: 'dark',
    contained: true,
    year: 2026,
    linkComponent: NextLink,
  }
}
