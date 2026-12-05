import type { Metadata } from 'next'
import { Heading, Icon, Link, Text } from '@kemo/ui'
import { BellIcon, HeartIcon, StarIcon } from 'lucide-react'
import { ComponentSection } from '@/components/reference/component-section'
import { ReferenceShell } from '@/components/reference/reference-shell'
import { HStack, Stack } from '../../../../styled-system/jsx'

const iconSizes = ['2xs', 'xs', 'sm', 'md', 'lg', 'xl'] as const

export const metadata: Metadata = { title: 'Type · Components' }

export default function TypographyPage() {
  return (
    <ReferenceShell group="typography">
      <ComponentSection title="Heading">
        <Stack gap="3">
          <Heading as="h3" textStyle="3xl">
            Heading 3xl
          </Heading>
          <Heading as="h3" textStyle="2xl">
            Heading 2xl
          </Heading>
          <Heading as="h3" textStyle="lg">
            Heading lg
          </Heading>
        </Stack>
      </ComponentSection>
      <ComponentSection title="Text">
        <Stack gap="3">
          <Text>
            Body text sets in DM Sans. The quick brown fox jumps over the lazy dog, 0123456789.
          </Text>
          <Text textStyle="sm" color="fg.muted">
            Muted small text for hints and captions.
          </Text>
        </Stack>
      </ComponentSection>
      <ComponentSection title="Link">
        <Text>
          Links look like this: <Link href="https://park-ui.com">Park UI documentation</Link>.
        </Text>
      </ComponentSection>
      <ComponentSection title="Icon">
        <Stack gap="3">
          <HStack gap="4">
            <Text width="20" textStyle="sm" color="fg.muted">
              sizes
            </Text>
            {iconSizes.map((size) => (
              <Icon key={size} size={size} aria-label={`Star (${size})`} role="img">
                <StarIcon />
              </Icon>
            ))}
          </HStack>
          <HStack gap="4">
            <Text width="20" textStyle="sm" color="fg.muted">
              color
            </Text>
            <Icon size="xl" color="fg.muted" aria-label="Bell (muted)" role="img">
              <BellIcon />
            </Icon>
            <Icon size="xl" color="error" aria-label="Heart (error)" role="img">
              <HeartIcon />
            </Icon>
          </HStack>
        </Stack>
      </ComponentSection>
    </ReferenceShell>
  )
}
