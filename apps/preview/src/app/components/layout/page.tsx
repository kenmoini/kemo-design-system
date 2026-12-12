import type { Metadata } from 'next'
import { AbsoluteCenter, Button, Group, Span, Text } from '@kenmoini/ui'
import { ComponentSection } from '@/components/reference/component-section'
import { ExampleRow } from '@/components/reference/example-row'
import { ReferenceShell } from '@/components/reference/reference-shell'
import { Box, Stack } from '../../../../styled-system/jsx'

const axes = ['horizontal', 'vertical', 'both'] as const

export const metadata: Metadata = { title: 'Layout · Components' }

export default function LayoutPage() {
  return (
    <ReferenceShell group="layout">
      <ComponentSection title="Absolute center">
        <ExampleRow label="Axis (the default is both)">
          {axes.map((axis) => (
            <Box
              key={axis}
              position="relative"
              width="40"
              height="24"
              borderWidth="1px"
              borderRadius="l2"
              bg="gray.subtle.bg"
            >
              <AbsoluteCenter axis={axis}>
                <Text textStyle="sm">{axis}</Text>
              </AbsoluteCenter>
            </Box>
          ))}
        </ExampleRow>
      </ComponentSection>
      <ComponentSection title="Group">
        <Stack gap="4">
          <ExampleRow label="Horizontal and vertical">
            <Group>
              <Button variant="outline">First</Button>
              <Button variant="outline">Second</Button>
              <Button variant="outline">Third</Button>
            </Group>
            <Group orientation="vertical">
              <Button variant="outline">Top</Button>
              <Button variant="outline">Middle</Button>
              <Button variant="outline">Bottom</Button>
            </Group>
          </ExampleRow>
          <ExampleRow label="Attached">
            <Group attached>
              <Button variant="outline">Day</Button>
              <Button variant="outline">Week</Button>
              <Button variant="outline">Month</Button>
            </Group>
            <Group attached orientation="vertical">
              <Button variant="outline">Up</Button>
              <Button variant="outline">Down</Button>
            </Group>
          </ExampleRow>
          <ExampleRow label="Grow (children share the width)">
            <Group grow width="full" maxWidth="md">
              <Button variant="subtle">Cancel</Button>
              <Button>Save</Button>
            </Group>
          </ExampleRow>
        </Stack>
      </ComponentSection>
      <ComponentSection title="Span">
        <Stack gap="4">
          <ExampleRow label="Inline styling through style props">
            <Text>
              A sentence with a <Span color="blue.solid.bg">coloured</Span>, a{' '}
              <Span fontWeight="bold">bold</Span> and a <Span textStyle="xs">smaller</Span> span.
            </Text>
          </ExampleRow>
          <ExampleRow label="As a block of its own">
            <Span display="inline-flex" px="2" py="1" borderRadius="l2" bg="gray.subtle.bg">
              Span with padding and a background
            </Span>
          </ExampleRow>
        </Stack>
      </ComponentSection>
    </ReferenceShell>
  )
}
