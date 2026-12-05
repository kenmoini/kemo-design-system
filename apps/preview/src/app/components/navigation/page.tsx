import type { Metadata } from 'next'
import { ReferenceShell } from '@/components/reference/reference-shell'

export const metadata: Metadata = { title: 'Navigation · Components' }

export default function NavigationPage() {
  return <ReferenceShell group="navigation">{null}</ReferenceShell>
}
