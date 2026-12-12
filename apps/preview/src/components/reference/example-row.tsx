import { Text } from '@kenmoini/ui'
import type { ReactNode } from 'react'
import { HStack, Stack } from '../../../styled-system/jsx'

/** A small muted label ("Sizes", "States") over one row of live examples. */
export function ExampleRow({ label, children }: Readonly<{ label: string; children: ReactNode }>) {
  return (
    <Stack gap="2">
      <Text textStyle="sm" color="fg.muted">
        {label}
      </Text>
      <HStack gap="4" flexWrap="wrap" alignItems="flex-start">
        {children}
      </HStack>
    </Stack>
  )
}
