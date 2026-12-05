import type { Metadata } from 'next'
import { Badge } from '@kemo/ui'
import { ComponentSection } from '@/components/reference/component-section'
import { ReferenceShell } from '@/components/reference/reference-shell'
import { HStack } from '../../../../styled-system/jsx'

export const metadata: Metadata = { title: 'Data · Components' }

export default function DataDisplayPage() {
  return (
    <ReferenceShell group="data-display">
      <ComponentSection title="Badge">
        <HStack gap="3">
          <Badge variant="solid">Solid</Badge>
          <Badge variant="surface">Surface</Badge>
          <Badge variant="subtle">Subtle</Badge>
          <Badge variant="outline">Outline</Badge>
        </HStack>
      </ComponentSection>
    </ReferenceShell>
  )
}
