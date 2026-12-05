import type { Metadata } from 'next'
import { ComponentSection } from '@/components/reference/component-section'
import {
  BreadcrumbExamples,
  PaginationExamples,
  TabsExamples,
} from '@/components/reference/navigation-examples'
import { ReferenceShell } from '@/components/reference/reference-shell'

export const metadata: Metadata = { title: 'Navigation · Components' }

export default function NavigationPage() {
  return (
    <ReferenceShell group="navigation">
      <ComponentSection title="Tabs">
        <TabsExamples />
      </ComponentSection>
      <ComponentSection title="Breadcrumb">
        <BreadcrumbExamples />
      </ComponentSection>
      <ComponentSection title="Pagination">
        <PaginationExamples />
      </ComponentSection>
    </ReferenceShell>
  )
}
