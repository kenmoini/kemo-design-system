import type { Metadata } from 'next'
import { ComponentSection } from '@/components/reference/component-section'
import {
  DialogExamples,
  DrawerExamples,
  HoverCardExamples,
  MenuExamples,
  PopoverExamples,
  ToastExamples,
  TooltipExamples,
} from '@/components/reference/overlays-examples'
import { ReferenceShell } from '@/components/reference/reference-shell'

export const metadata: Metadata = { title: 'Overlays · Components' }

export default function OverlaysPage() {
  return (
    <ReferenceShell group="overlays">
      <ComponentSection title="Dialog">
        <DialogExamples />
      </ComponentSection>
      <ComponentSection title="Drawer">
        <DrawerExamples />
      </ComponentSection>
      <ComponentSection title="Popover">
        <PopoverExamples />
      </ComponentSection>
      <ComponentSection title="Hover card">
        <HoverCardExamples />
      </ComponentSection>
      <ComponentSection title="Tooltip">
        <TooltipExamples />
      </ComponentSection>
      <ComponentSection title="Menu">
        <MenuExamples />
      </ComponentSection>
      <ComponentSection title="Toast">
        <ToastExamples />
      </ComponentSection>
    </ReferenceShell>
  )
}
