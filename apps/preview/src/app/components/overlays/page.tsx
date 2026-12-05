import type { Metadata } from 'next'
import { ReferenceShell } from '@/components/reference/reference-shell'

export const metadata: Metadata = { title: 'Overlays · Components' }

export default function OverlaysPage() {
  return <ReferenceShell group="overlays">{null}</ReferenceShell>
}
