import type { Metadata } from 'next'
import { ReferenceShell } from '@/components/reference/reference-shell'

export const metadata: Metadata = { title: 'Pickers · Components' }

export default function PickersPage() {
  return <ReferenceShell group="pickers">{null}</ReferenceShell>
}
