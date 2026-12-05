import type { Metadata } from 'next'
import {
  Alert,
  Button,
  Card,
  Loader,
  Skeleton,
  SkeletonCircle,
  SkeletonText,
  Spinner,
  Text,
} from '@kemo/ui'
import { ComponentSection } from '@/components/reference/component-section'
import { ReferenceShell } from '@/components/reference/reference-shell'
import { HStack, Stack } from '../../../../styled-system/jsx'

const spinnerSizes = ['xs', 'sm', 'md', 'lg', 'xl', '2xl'] as const

export const metadata: Metadata = { title: 'Surfaces · Components' }

export default function SurfacesPage() {
  return (
    <ReferenceShell group="surfaces">
      <ComponentSection title="Card">
        <Card.Root maxWidth="md">
          <Card.Header>
            <Card.Title>Team workspace</Card.Title>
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
      </ComponentSection>
      <ComponentSection title="Alert">
        <Alert.Root>
          <Alert.Indicator />
          <Alert.Content>
            <Alert.Title>Heads up</Alert.Title>
            <Alert.Description>
              This alert uses the default status (info), drawn from the blue palette.
            </Alert.Description>
          </Alert.Content>
        </Alert.Root>
      </ComponentSection>
      <ComponentSection title="Skeleton">
        <HStack gap="4" alignItems="flex-start" maxWidth="md">
          <SkeletonCircle boxSize="12" />
          <SkeletonText noOfLines={3} />
        </HStack>
        <Skeleton height="24" maxWidth="md" />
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
    </ReferenceShell>
  )
}
