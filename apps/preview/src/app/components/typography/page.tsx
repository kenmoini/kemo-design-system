import type { Metadata } from 'next'
import { Heading, Icon, Link, Text } from '@kenmoini/ui'
import { BellIcon, HeartIcon, StarIcon } from 'lucide-react'
import { ComponentSection } from '@/components/reference/component-section'
import { ExampleRow } from '@/components/reference/example-row'
import { ReferenceShell } from '@/components/reference/reference-shell'
import { HStack, Stack } from '../../../../styled-system/jsx'

const iconSizes = ['2xs', 'xs', 'sm', 'md', 'lg', 'xl'] as const

export const metadata: Metadata = { title: 'Type · Components' }

export default function TypographyPage() {
  return (
    <ReferenceShell group="typography">
      <ComponentSection title="Heading">
        <Stack gap="3">
          <Heading as="h3" textStyle="7xl" overflowWrap="anywhere">
            Heading 7xl
          </Heading>
          <Heading as="h3" textStyle="6xl" overflowWrap="anywhere">
            Heading 6xl
          </Heading>
          <Heading as="h3" textStyle="5xl">
            Heading 5xl
          </Heading>
          <Heading as="h3" textStyle="4xl">
            Heading 4xl
          </Heading>
          <Heading as="h3" textStyle="3xl">
            Heading 3xl
          </Heading>
          <Heading as="h3" textStyle="2xl">
            Heading 2xl
          </Heading>
          <Heading as="h3" textStyle="xl">
            Heading xl
          </Heading>
          <Heading as="h3" textStyle="lg">
            Heading lg
          </Heading>
          <Heading as="h3" textStyle="md">
            Heading md
          </Heading>
          <Heading as="h3" textStyle="sm">
            Heading sm
          </Heading>
          <Heading as="h3" textStyle="xs">
            Heading xs
          </Heading>
        </Stack>
      </ComponentSection>
      <ComponentSection title="Text">
        <Stack gap="4">
          <ExampleRow label="Sizes">
            <Stack gap="2">
              <Text textStyle="xl">Text xl: the quick brown fox jumps over the lazy dog.</Text>
              <Text textStyle="lg">Text lg: the quick brown fox jumps over the lazy dog.</Text>
              <Text textStyle="md">Text md: the quick brown fox jumps over the lazy dog.</Text>
              <Text textStyle="sm">Text sm: the quick brown fox jumps over the lazy dog.</Text>
              <Text textStyle="xs">Text xs: the quick brown fox jumps over the lazy dog.</Text>
            </Stack>
          </ExampleRow>
          <ExampleRow label="Label style">
            <Text textStyle="label">Label text for a field or a row</Text>
          </ExampleRow>
          <ExampleRow label="Colors">
            <Text color="fg.default">Default text</Text>
            <Text color="fg.muted">Muted text</Text>
            <Text color="fg.subtle">Subtle text</Text>
          </ExampleRow>
        </Stack>
      </ComponentSection>
      <ComponentSection title="Link">
        <Stack gap="4">
          <ExampleRow label="Variants">
            <Link href="#link" variant="underline">
              Underline link
            </Link>
            <Link href="#link" variant="plain">
              Plain link (underline on hover)
            </Link>
          </ExampleRow>
          <ExampleRow label="Colors">
            <Link href="#link" colorPalette="blue">
              blue link
            </Link>
            <Link href="#link" colorPalette="green">
              green link
            </Link>
            <Link href="#link" colorPalette="red">
              red link
            </Link>
          </ExampleRow>
          <ExampleRow label="In a sentence">
            <Text>
              Read the <Link href="#link">reference notes</Link> before you start.
            </Text>
          </ExampleRow>
        </Stack>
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
