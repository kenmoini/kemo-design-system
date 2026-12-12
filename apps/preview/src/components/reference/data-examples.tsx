'use client'

import { Button, Clipboard, DisplayValue, IconButton, Input, Text } from '@kenmoini/ui'
import { Stack } from '../../../styled-system/jsx'
import { ExampleRow } from './example-row'

const formatPrice = (cents: number) => `$${(cents / 100).toFixed(2)}`

/** A value, a formatted value, and the three empty states that show the "no value" dash. */
export function DisplayValueExamples() {
  return (
    <Stack gap="4">
      <ExampleRow label="With a value">
        <Text as="div">
          Plan: <DisplayValue value="Pro" />
        </Text>
        <Text as="div">
          Seats: <DisplayValue value={12} />
        </Text>
      </ExampleRow>
      <ExampleRow label="Formatted">
        <Text as="div">
          Total: <DisplayValue value={129900} formatValue={formatPrice} />
        </Text>
      </ExampleRow>
      <ExampleRow label="Empty (null, empty string, empty list)">
        <Text as="div">
          Owner: <DisplayValue value={null} />
        </Text>
        <Text as="div">
          Region: <DisplayValue value="" />
        </Text>
        <Text as="div">
          Tags: <DisplayValue value={[]} />
        </Text>
      </ExampleRow>
    </Stack>
  )
}

/**
 * The recipe styles only the root and label. The input and the trigger are bare slots, so they are
 * composed `asChild` onto the library's `Input`, `IconButton` and `Button`.
 */
export function ClipboardExamples() {
  return (
    <Stack gap="4" maxWidth="md">
      <ExampleRow label="Input and icon trigger">
        <Clipboard.Root value="npm install @kenmoini/ui" width="full">
          <Clipboard.Label>Install command</Clipboard.Label>
          <Clipboard.Control display="flex" gap="2" width="full">
            <Clipboard.Input asChild>
              <Input flex="1" />
            </Clipboard.Input>
            <Clipboard.Trigger asChild>
              <IconButton variant="outline">
                <Clipboard.Indicator />
              </IconButton>
            </Clipboard.Trigger>
          </Clipboard.Control>
        </Clipboard.Root>
      </ExampleRow>
      <ExampleRow label="Text trigger">
        <Clipboard.Root value="https://kemo.example/share/7f3a" width="full">
          <Clipboard.Label>Share link</Clipboard.Label>
          <Clipboard.Control display="flex" gap="2" width="full">
            <Clipboard.Input asChild>
              <Input flex="1" />
            </Clipboard.Input>
            <Clipboard.Trigger asChild>
              <Button variant="subtle" aria-label="Copy share link">
                <Clipboard.CopyText />
              </Button>
            </Clipboard.Trigger>
          </Clipboard.Control>
        </Clipboard.Root>
      </ExampleRow>
    </Stack>
  )
}
