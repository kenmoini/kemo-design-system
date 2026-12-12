import type { Metadata } from 'next'
import { ChevronDownIcon } from 'lucide-react'
import {
  Accordion,
  Alert,
  Button,
  Card,
  Collapsible,
  Loader,
  ScrollArea,
  Skeleton,
  SkeletonCircle,
  SkeletonText,
  Spinner,
  Splitter,
  Text,
} from '@kenmoini/ui'
import { ComponentSection } from '@/components/reference/component-section'
import { ExampleRow } from '@/components/reference/example-row'
import { ReferenceShell } from '@/components/reference/reference-shell'
import { Box, HStack, Stack } from '../../../../styled-system/jsx'

const spinnerSizes = ['xs', 'sm', 'md', 'lg', 'xl', '2xl'] as const
const cardVariants = ['elevated', 'outline', 'subtle'] as const
const alertVariants = ['solid', 'surface', 'subtle', 'outline'] as const
const alertStatuses = ['info', 'success', 'warning', 'error', 'neutral'] as const
const skeletonVariants = ['pulse', 'shine', 'none'] as const
const scrollbarVariants = ['auto', 'visible'] as const
const scrollSizes = ['xs', 'sm', 'md', 'lg'] as const
const scrollLines = Array.from({ length: 14 }, (_, index) => `Entry ${index + 1}`)

export const metadata: Metadata = { title: 'Surfaces · Components' }

export default function SurfacesPage() {
  return (
    <ReferenceShell group="surfaces">
      <ComponentSection title="Card">
        <Stack gap="4" maxWidth="md">
          {cardVariants.map((variant) => (
            <Card.Root key={variant} variant={variant}>
              <Card.Header>
                <Card.Title>Team workspace ({variant})</Card.Title>
                <Card.Description>Invite teammates and share projects.</Card.Description>
              </Card.Header>
              <Card.Body>
                <Text>Members get access to every project in the workspace.</Text>
              </Card.Body>
              <Card.Footer>
                <Button variant="outline">Cancel</Button>
                <Button>Invite</Button>
              </Card.Footer>
            </Card.Root>
          ))}
        </Stack>
      </ComponentSection>
      <ComponentSection title="Alert">
        <Stack gap="5">
          {alertVariants.map((variant) => (
            <ExampleRow key={variant} label={`Variant: ${variant}, every status`}>
              <Stack gap="2" width="full">
                {alertStatuses.map((status) => (
                  <Alert.Root key={status} variant={variant} status={status}>
                    <Alert.Indicator />
                    <Alert.Content>
                      <Alert.Title>
                        {variant} {status}
                      </Alert.Title>
                    </Alert.Content>
                  </Alert.Root>
                ))}
              </Stack>
            </ExampleRow>
          ))}
          <ExampleRow label="Sizes">
            <Stack gap="2" width="full">
              {(['md', 'lg'] as const).map((size) => (
                <Alert.Root key={size} size={size}>
                  <Alert.Indicator />
                  <Alert.Content>
                    <Alert.Title>Heads up ({size})</Alert.Title>
                    <Alert.Description>
                      The default status is info, drawn from the blue palette.
                    </Alert.Description>
                  </Alert.Content>
                </Alert.Root>
              ))}
            </Stack>
          </ExampleRow>
        </Stack>
      </ComponentSection>
      <ComponentSection title="Accordion">
        <Stack gap="5" maxWidth="md">
          <ExampleRow label="Outline (first item open)">
            <Accordion.Root defaultValue={['shipping']}>
              {[
                ['shipping', 'Shipping', 'Orders leave the warehouse within two working days.'],
                ['returns', 'Returns', 'Items can be sent back within 30 days.'],
                ['warranty', 'Warranty', 'Every product carries a two-year warranty.'],
              ].map(([value, title, body]) => (
                <Accordion.Item key={value} value={value!}>
                  <Accordion.ItemTrigger>
                    {title}
                    <Accordion.ItemIndicator />
                  </Accordion.ItemTrigger>
                  <Accordion.ItemContent>
                    <Accordion.ItemBody>{body}</Accordion.ItemBody>
                  </Accordion.ItemContent>
                </Accordion.Item>
              ))}
            </Accordion.Root>
          </ExampleRow>
          <ExampleRow label="Plain, with a disabled item">
            <Accordion.Root variant="plain">
              {[
                ['account', 'Account', 'Change your name, email and avatar.'],
                ['security', 'Security', 'Turn on two-step verification.'],
              ].map(([value, title, body]) => (
                <Accordion.Item key={value} value={value!}>
                  <Accordion.ItemTrigger>
                    {title}
                    <Accordion.ItemIndicator />
                  </Accordion.ItemTrigger>
                  <Accordion.ItemContent>
                    <Accordion.ItemBody>{body}</Accordion.ItemBody>
                  </Accordion.ItemContent>
                </Accordion.Item>
              ))}
              <Accordion.Item value="billing" disabled>
                <Accordion.ItemTrigger>
                  Billing
                  <Accordion.ItemIndicator />
                </Accordion.ItemTrigger>
                <Accordion.ItemContent>
                  <Accordion.ItemBody>Billing is managed by your organisation.</Accordion.ItemBody>
                </Accordion.ItemContent>
              </Accordion.Item>
            </Accordion.Root>
          </ExampleRow>
        </Stack>
      </ComponentSection>
      <ComponentSection title="Collapsible">
        <Stack gap="4" maxWidth="md">
          <ExampleRow label="Closed on load">
            <Collapsible.Root width="full">
              <Collapsible.Trigger asChild>
                <Button variant="outline">
                  Advanced options
                  <ChevronDownIcon />
                </Button>
              </Collapsible.Trigger>
              <Collapsible.Content>
                <Box pt="3">
                  <Text color="fg.muted">Delimiter and system events are included.</Text>
                </Box>
              </Collapsible.Content>
            </Collapsible.Root>
          </ExampleRow>
          <ExampleRow label="Open on load">
            <Collapsible.Root defaultOpen width="full">
              <Collapsible.Trigger asChild>
                <Button variant="subtle">Release notes</Button>
              </Collapsible.Trigger>
              <Collapsible.Content>
                <Box pt="3">
                  <Text color="fg.muted">Version 2.4 adds the reference pages.</Text>
                </Box>
              </Collapsible.Content>
            </Collapsible.Root>
          </ExampleRow>
        </Stack>
      </ComponentSection>
      <ComponentSection title="Skeleton">
        <Stack gap="4" maxWidth="md">
          <ExampleRow label="Variants (none has no fill of its own, so it gets a background here)">
            {skeletonVariants.map((variant) => (
              <Skeleton
                key={variant}
                variant={variant}
                width="24"
                height="12"
                bg={variant === 'none' ? 'gray.subtle.bg' : undefined}
              />
            ))}
          </ExampleRow>
          <ExampleRow label="Circle, by variant">
            {skeletonVariants.map((variant) => (
              <SkeletonCircle
                key={variant}
                variant={variant}
                boxSize="12"
                bg={variant === 'none' ? 'gray.subtle.bg' : undefined}
              />
            ))}
          </ExampleRow>
          <ExampleRow label="Text (three lines, then one)">
            <SkeletonText noOfLines={3} />
            <SkeletonText noOfLines={1} />
          </ExampleRow>
          <ExampleRow label="Loading ends (shows its content)">
            <Skeleton loading={false} variant="none">
              <Text>Content that has loaded.</Text>
            </Skeleton>
          </ExampleRow>
        </Stack>
      </ComponentSection>
      <ComponentSection title="Spinner">
        <HStack gap="6" flexWrap="wrap">
          {spinnerSizes.map((size) => (
            <HStack key={size} gap="2">
              <Spinner size={size} role="status" aria-label={`Loading (${size})`} />
              <Text textStyle="sm" color="fg.muted">
                {size}
              </Text>
            </HStack>
          ))}
        </HStack>
      </ComponentSection>
      <ComponentSection title="Loader">
        <Stack gap="3" alignItems="flex-start">
          <HStack gap="3">
            <Text width="32" textStyle="sm" color="fg.muted">
              with text
            </Text>
            <Button variant="outline" disabled>
              <Loader text="Saving" />
            </Button>
          </HStack>
          <HStack gap="3">
            <Text width="32" textStyle="sm" color="fg.muted">
              spinner at end
            </Text>
            <Button variant="outline" disabled>
              <Loader text="Saving" spinnerPlacement="end" />
            </Button>
          </HStack>
          <HStack gap="3">
            <Text width="32" textStyle="sm" color="fg.muted">
              over its content
            </Text>
            <Button variant="outline" disabled aria-label="Saving">
              <Loader>Saving</Loader>
            </Button>
          </HStack>
          <HStack gap="3">
            <Text width="32" textStyle="sm" color="fg.muted">
              not visible
            </Text>
            <Button variant="outline">
              <Loader visible={false}>Saving</Loader>
            </Button>
          </HStack>
        </Stack>
      </ComponentSection>
      <ComponentSection title="Scroll area">
        <Stack gap="4">
          <ExampleRow label="Scrollbar">
            {scrollbarVariants.map((scrollbar) => (
              <ScrollArea.Root
                key={scrollbar}
                scrollbar={scrollbar}
                height="40"
                width="56"
                borderWidth="1px"
                borderRadius="l2"
              >
                <ScrollArea.Viewport role="region" aria-label={`Entries (scrollbar ${scrollbar})`}>
                  <ScrollArea.Content>
                    <Stack gap="2" p="3">
                      {scrollLines.map((line) => (
                        <Text key={line}>{line}</Text>
                      ))}
                    </Stack>
                  </ScrollArea.Content>
                </ScrollArea.Viewport>
                <ScrollArea.Scrollbar orientation="vertical" />
              </ScrollArea.Root>
            ))}
          </ExampleRow>
          <ExampleRow label="Sizes (visible scrollbar)">
            {scrollSizes.map((size) => (
              <ScrollArea.Root key={size} size={size} scrollbar="visible" height="32" width="40">
                <ScrollArea.Viewport role="region" aria-label={`Entries (${size})`}>
                  <ScrollArea.Content>
                    <Stack gap="2" p="3">
                      {scrollLines.map((line) => (
                        <Text key={line}>{line}</Text>
                      ))}
                    </Stack>
                  </ScrollArea.Content>
                </ScrollArea.Viewport>
                <ScrollArea.Scrollbar orientation="vertical" />
              </ScrollArea.Root>
            ))}
          </ExampleRow>
        </Stack>
      </ComponentSection>
      <ComponentSection title="Splitter">
        <Stack gap="4">
          <ExampleRow label="Horizontal (arrow keys on the handle resize)">
            <Box width="full" height="40">
              <Splitter.Root
                height="full"
                panels={[{ id: 'a' }, { id: 'b' }]}
                defaultSize={[50, 50]}
              >
                <Splitter.Panel id="a">
                  <Text>Navigator</Text>
                </Splitter.Panel>
                <Splitter.ResizeTrigger id="a:b" aria-label="Resize panels (horizontal)" />
                <Splitter.Panel id="b">
                  <Text>Editor</Text>
                </Splitter.Panel>
              </Splitter.Root>
            </Box>
          </ExampleRow>
          <ExampleRow label="Vertical">
            <Box width="full" height="56">
              <Splitter.Root
                height="full"
                orientation="vertical"
                panels={[{ id: 'a' }, { id: 'b' }]}
                defaultSize={[50, 50]}
              >
                <Splitter.Panel id="a">
                  <Text>Preview</Text>
                </Splitter.Panel>
                <Splitter.ResizeTrigger id="a:b" aria-label="Resize panels (vertical)" />
                <Splitter.Panel id="b">
                  <Text>Console</Text>
                </Splitter.Panel>
              </Splitter.Root>
            </Box>
          </ExampleRow>
        </Stack>
      </ComponentSection>
    </ReferenceShell>
  )
}
