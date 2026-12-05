import type { Metadata } from 'next'
import { ReferenceShell } from '@/components/reference/reference-shell'

export const metadata: Metadata = { title: 'Layout · Components' }

export default function LayoutPage() {
  return <ReferenceShell group="layout">{null}</ReferenceShell>
}
