'use client'
import { SiteLayout } from '@kemo/ui'
import NextLink from 'next/link'
import type { ReactNode } from 'react'
import { BrandMark } from '@/components/brand-mark'

const nav = [
  { label: 'Product', href: '/blank/site' },
  { label: 'Docs', href: '/blank/site-fill' },
  { label: 'Pricing', href: '/blank/site' },
]

export interface SiteFrameProps {
  section?: string
  /** `fill` makes the page exactly the viewport height, without a footer. */
  content?: 'page' | 'fill'
  children: ReactNode
}

/** The preview's standalone site chrome (outside the console shell) around any page content. */
export function SiteFrame({ section, content, children }: SiteFrameProps) {
  return (
    <SiteLayout
      logo={<BrandMark letter="K" />}
      brand="Kemo"
      section={section}
      indexHref="/"
      navLabel="Site"
      nav={nav}
      year={2026}
      linkComponent={NextLink}
      content={content}
    >
      {children}
    </SiteLayout>
  )
}
