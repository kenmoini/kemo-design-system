'use client'
import { SiteLayout } from '@kenmoini/ui'
import NextLink from 'next/link'
import type { ReactNode } from 'react'
import { BrandMark } from '@/components/brand-mark'
import { useCurrentPath } from '@/lib/current-path'

const nav = [
  { label: 'Starter', href: '/blank/site' },
  { label: 'Full height', href: '/blank/site-fill' },
  { label: 'Home', href: '/' },
]

export interface SiteFrameProps {
  section?: string
  /** `fill` makes the page exactly the viewport height, without a footer. */
  content?: 'page' | 'fill'
  children: ReactNode
}

/** The preview's standalone site chrome (outside the console shell) around any page content. */
export function SiteFrame({ section, content, children }: SiteFrameProps) {
  const pathname = useCurrentPath()
  return (
    <SiteLayout
      logo={<BrandMark letter="K" />}
      brand="Kemo"
      section={section}
      indexHref="/"
      navLabel="Site"
      nav={nav.map((item) => ({ ...item, current: item.href === pathname }))}
      year={2026}
      linkComponent={NextLink}
      content={content}
    >
      {children}
    </SiteLayout>
  )
}
