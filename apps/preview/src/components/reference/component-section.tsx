import { Heading } from '@kenmoini/ui'
import type { ReactNode } from 'react'
import { sectionId } from '@/lib/component-groups'
import { Stack } from '../../../styled-system/jsx'

/** One component's section on a reference page; its `h2` carries the id the rail links to. */
export function ComponentSection({
  title,
  children,
}: Readonly<{ title: string; children: ReactNode }>) {
  return (
    <Stack as="section" gap="4">
      <Heading as="h2" id={sectionId(title)} textStyle="xl" scrollMarginTop="6">
        {title}
      </Heading>
      {children}
    </Stack>
  )
}
