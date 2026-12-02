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
import { PageHeader } from '@/components/page-header'
import { Section } from '@/components/section'
import { HStack, Stack } from '../../../../styled-system/jsx'

const spinnerSizes = ['xs', 'sm', 'md', 'lg', 'xl', '2xl'] as const

export const metadata: Metadata = { title: 'Surfaces' }

export default function SurfacesPage() {
  return (
    <>
      <PageHeader title="Surfaces">
        Cards with a header, body and footer, an alert, and loading indicators: skeletons, spinners
        and loaders.
      </PageHeader>
      <Section title="Card">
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
      </Section>
      <Section title="Alert">
        <Alert.Root>
          <Alert.Indicator />
          <Alert.Content>
            <Alert.Title>Heads up</Alert.Title>
            <Alert.Description>
              This alert uses the default status (info), drawn from the blue palette.
            </Alert.Description>
          </Alert.Content>
        </Alert.Root>
      </Section>
      <Section title="Skeleton">
        <HStack gap="4" alignItems="flex-start" maxWidth="md">
          <SkeletonCircle boxSize="12" />
          <SkeletonText noOfLines={3} />
        </HStack>
        <Skeleton height="24" maxWidth="md" />
      </Section>
      <Section title="Spinner">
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
      </Section>
      <Section title="Loader">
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
      </Section>
    </>
  )
}
