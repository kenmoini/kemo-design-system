'use client'
import type { ReactNode } from 'react'
import { Button } from '../../components/ui'
import { SiteLayout } from '../../layouts/site-layout'
import { SubscribeDialog } from './subscribe-dialog'
import type { BlogChromeProps } from './types'

export type BlogLayoutProps = Pick<
  BlogChromeProps,
  | 'logo'
  | 'brand'
  | 'section'
  | 'nav'
  | 'footer'
  | 'onSubscribe'
  | 'linkComponent'
  | 'indexHref'
  | 'year'
> & {
  /** Drop the top bar's Subscribe button (a page that shows its own form). */
  hideSubscribe?: boolean
  children: ReactNode
}

/** The blog's own page chrome (outside the console shell): top bar, main and footer. */
export function BlogLayout({
  logo,
  brand,
  section = 'Blog',
  nav,
  footer,
  onSubscribe,
  hideSubscribe,
  linkComponent,
  indexHref,
  year,
  children,
}: BlogLayoutProps) {
  return (
    <SiteLayout
      logo={logo}
      brand={brand}
      section={section}
      indexHref={indexHref}
      nav={nav}
      navLabel="Blog"
      footer={footer}
      year={year}
      linkComponent={linkComponent}
      actions={
        onSubscribe && !hideSubscribe ? (
          <SubscribeDialog
            onSubscribe={onSubscribe}
            trigger={<Button size="sm">Subscribe</Button>}
          />
        ) : null
      }
    >
      {children}
    </SiteLayout>
  )
}
