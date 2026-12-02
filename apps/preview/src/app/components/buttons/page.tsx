import type { Metadata } from 'next'
import { Badge, Button, ButtonGroup, CloseButton, IconButton, Text } from '@kemo/ui'
import { PlusIcon } from 'lucide-react'
import { PageHeader } from '@/components/page-header'
import { Section } from '@/components/section'
import { HStack, Stack } from '../../../../styled-system/jsx'

const buttonVariants = ['solid', 'subtle', 'surface', 'outline', 'plain'] as const
const buttonSizes = ['xs', 'sm', 'md', 'lg'] as const
const groupLabels = ['Day', 'Week', 'Month'] as const

export const metadata: Metadata = { title: 'Buttons' }

export default function ButtonsPage() {
  return (
    <>
      <PageHeader title="Buttons">
        Every button variant at every size, the loading state, button groups, icon and close
        buttons, and badges.
      </PageHeader>
      <Section title="Button">
        <Stack gap="3">
          {buttonVariants.map((variant) => (
            <HStack key={variant} gap="3" flexWrap="wrap">
              <Text width="20" textStyle="sm" color="fg.muted">
                {variant}
              </Text>
              {buttonSizes.map((size) => (
                <Button key={size} variant={variant} size={size}>
                  Button {size}
                </Button>
              ))}
            </HStack>
          ))}
          <HStack gap="3">
            <Text width="20" textStyle="sm" color="fg.muted">
              loading
            </Text>
            <Button loading loadingText="Saving">
              Save
            </Button>
          </HStack>
        </Stack>
      </Section>
      <Section title="Icon button">
        <HStack gap="3">
          <IconButton aria-label="Add (solid)">
            <PlusIcon />
          </IconButton>
          <IconButton aria-label="Add (outline)" variant="outline">
            <PlusIcon />
          </IconButton>
          <IconButton aria-label="Add (plain)" variant="plain">
            <PlusIcon />
          </IconButton>
        </HStack>
      </Section>
      <Section title="Button group">
        <Stack gap="3">
          <HStack gap="3">
            <Text width="20" textStyle="sm" color="fg.muted">
              spaced
            </Text>
            <ButtonGroup variant="outline">
              {groupLabels.map((label) => (
                <Button key={label}>{label}</Button>
              ))}
            </ButtonGroup>
          </HStack>
          {buttonVariants.map((variant) => (
            <HStack key={variant} gap="3">
              <Text width="20" textStyle="sm" color="fg.muted">
                {variant}
              </Text>
              <ButtonGroup variant={variant} attached>
                {groupLabels.map((label) => (
                  <Button key={label}>{label}</Button>
                ))}
              </ButtonGroup>
            </HStack>
          ))}
          <HStack gap="3">
            <Text width="20" textStyle="sm" color="fg.muted">
              sm
            </Text>
            <ButtonGroup variant="outline" size="sm" attached>
              {groupLabels.map((label) => (
                <Button key={label}>{label}</Button>
              ))}
            </ButtonGroup>
          </HStack>
          <HStack gap="3" alignItems="flex-start">
            <Text width="20" textStyle="sm" color="fg.muted">
              vertical
            </Text>
            <ButtonGroup variant="subtle" orientation="vertical" attached>
              <Button>Top</Button>
              <Button>Middle</Button>
              <Button>Bottom</Button>
            </ButtonGroup>
          </HStack>
        </Stack>
      </Section>
      <Section title="Close button">
        <Stack gap="3">
          {buttonVariants.map((variant) => (
            <HStack key={variant} gap="3">
              <Text width="20" textStyle="sm" color="fg.muted">
                {variant}
              </Text>
              <CloseButton variant={variant} aria-label={`Close (${variant})`} />
            </HStack>
          ))}
          <HStack gap="3">
            <Text width="20" textStyle="sm" color="fg.muted">
              sizes
            </Text>
            {buttonSizes.map((size) => (
              <CloseButton key={size} size={size} aria-label={`Close (${size})`} />
            ))}
          </HStack>
        </Stack>
      </Section>
      <Section title="Badge">
        <HStack gap="3">
          <Badge variant="solid">Solid</Badge>
          <Badge variant="surface">Surface</Badge>
          <Badge variant="subtle">Subtle</Badge>
          <Badge variant="outline">Outline</Badge>
        </HStack>
      </Section>
    </>
  )
}
