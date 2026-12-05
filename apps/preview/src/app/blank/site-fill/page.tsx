import type { Metadata } from 'next'
import { SiteBlankDemo } from '@/components/site/site-blank-demo'

export const metadata: Metadata = { title: 'Standalone blank page: full height' }

export default function SiteBlankFillRoute() {
  return <SiteBlankDemo content="fill" />
}
