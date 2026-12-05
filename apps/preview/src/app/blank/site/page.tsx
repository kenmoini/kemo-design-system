import type { Metadata } from 'next'
import { SiteBlankDemo } from '@/components/site/site-blank-demo'

export const metadata: Metadata = { title: 'Standalone blank page' }

export default function SiteBlankRoute() {
  return <SiteBlankDemo />
}
