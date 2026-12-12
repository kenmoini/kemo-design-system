import type { Metadata } from 'next'
import {
  Button,
  ButtonGroup,
  CloseButton,
  IconButton,
  SegmentGroup,
  Text,
  ToggleGroup,
} from '@kenmoini/ui'
import { BoldIcon, ItalicIcon, PlusIcon, UnderlineIcon } from 'lucide-react'
import { ComponentSection } from '@/components/reference/component-section'
import { ReferenceShell } from '@/components/reference/reference-shell'
import { HStack, Stack } from '../../../../styled-system/jsx'

const buttonVariants = ['solid', 'subtle', 'surface', 'outline', 'plain'] as const
const buttonSizes = ['2xs', 'xs', 'sm', 'md', 'lg', 'xl', '2xl'] as const
const segmentSizes = ['xs', 'sm', 'md', 'lg', 'xl'] as const
const periods = ['Day', 'Week', 'Month'] as const
const groupLabels = ['Day', 'Week', 'Month'] as const

export const metadata: Metadata = { title: 'Buttons · Components' }

export default function ButtonsPage() {
  return (
    <ReferenceShell group="buttons">
      <ComponentSection title="Button">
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
          <HStack gap="3" flexWrap="wrap">
            <Text width="20" textStyle="sm" color="fg.muted">
              loading
            </Text>
            <Button loading loadingText="Saving">
              Save
            </Button>
          </HStack>
          <HStack gap="3" flexWrap="wrap">
            <Text width="20" textStyle="sm" color="fg.muted">
              disabled
            </Text>
            <Button disabled>Disabled</Button>
          </HStack>
        </Stack>
      </ComponentSection>
      <ComponentSection title="Icon button">
        <Stack gap="3">
          {buttonVariants.map((variant) => (
            <HStack key={variant} gap="3" flexWrap="wrap">
              <Text width="20" textStyle="sm" color="fg.muted">
                {variant}
              </Text>
              <IconButton variant={variant} aria-label={`Add (${variant})`}>
                <PlusIcon />
              </IconButton>
            </HStack>
          ))}
          <HStack gap="3" flexWrap="wrap">
            <Text width="20" textStyle="sm" color="fg.muted">
              sizes
            </Text>
            {buttonSizes.map((size) => (
              <IconButton key={size} variant="outline" size={size} aria-label={`Add (${size})`}>
                <PlusIcon />
              </IconButton>
            ))}
          </HStack>
        </Stack>
      </ComponentSection>
      <ComponentSection title="Button group">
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
      </ComponentSection>
      <ComponentSection title="Close button">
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
            <HStack gap="3" flexWrap="wrap">
              {buttonSizes.map((size) => (
                <CloseButton key={size} size={size} aria-label={`Close (${size})`} />
              ))}
            </HStack>
          </HStack>
        </Stack>
      </ComponentSection>
      <ComponentSection title="Toggle group">
        <Stack gap="3">
          <HStack gap="3" flexWrap="wrap">
            <Text width="20" textStyle="sm" color="fg.muted">
              multiple
            </Text>
            <ToggleGroup.Root multiple defaultValue={['bold']} aria-label="Text style">
              <ToggleGroup.Item value="bold" aria-label="Bold" asChild>
                <IconButton variant="plain" size="sm">
                  <BoldIcon />
                </IconButton>
              </ToggleGroup.Item>
              <ToggleGroup.Item value="italic" aria-label="Italic" asChild>
                <IconButton variant="plain" size="sm">
                  <ItalicIcon />
                </IconButton>
              </ToggleGroup.Item>
              <ToggleGroup.Item value="underline" aria-label="Underline" asChild>
                <IconButton variant="plain" size="sm">
                  <UnderlineIcon />
                </IconButton>
              </ToggleGroup.Item>
            </ToggleGroup.Root>
          </HStack>
          <HStack gap="3" flexWrap="wrap">
            <Text width="20" textStyle="sm" color="fg.muted">
              single
            </Text>
            <ToggleGroup.Root defaultValue={['Week']} aria-label="Period (toggle)">
              {periods.map((period) => (
                <ToggleGroup.Item key={period} value={period} asChild>
                  <Button variant="plain" size="sm">
                    {period}
                  </Button>
                </ToggleGroup.Item>
              ))}
            </ToggleGroup.Root>
          </HStack>
          <HStack gap="3" flexWrap="wrap">
            <Text width="20" textStyle="sm" color="fg.muted">
              outline
            </Text>
            <ToggleGroup.Root
              variant="outline"
              defaultValue={['Week']}
              aria-label="Period (outline)"
            >
              {periods.map((period) => (
                <ToggleGroup.Item key={period} value={period} asChild>
                  <Button variant="plain" size="sm">
                    {period}
                  </Button>
                </ToggleGroup.Item>
              ))}
            </ToggleGroup.Root>
          </HStack>
          <HStack gap="3" flexWrap="wrap">
            <Text width="20" textStyle="sm" color="fg.muted">
              disabled
            </Text>
            <ToggleGroup.Root disabled defaultValue={['Day']} aria-label="Period (disabled)">
              {periods.map((period) => (
                <ToggleGroup.Item key={period} value={period} asChild>
                  <Button variant="plain" size="sm">
                    {period}
                  </Button>
                </ToggleGroup.Item>
              ))}
            </ToggleGroup.Root>
          </HStack>
        </Stack>
      </ComponentSection>
      <ComponentSection title="Segment group">
        <Stack gap="3">
          {segmentSizes.map((size) => (
            <HStack key={size} gap="3" flexWrap="wrap">
              <Text width="20" textStyle="sm" color="fg.muted">
                {size}
              </Text>
              <SegmentGroup.Root defaultValue="Week" size={size} aria-label={`Period (${size})`}>
                <SegmentGroup.Indicator />
                <SegmentGroup.Items items={[...periods]} />
              </SegmentGroup.Root>
            </HStack>
          ))}
          <HStack gap="3" flexWrap="wrap">
            <Text width="20" textStyle="sm" color="fg.muted">
              disabled item
            </Text>
            <SegmentGroup.Root defaultValue="Day" aria-label="Period (one disabled)">
              <SegmentGroup.Indicator />
              <SegmentGroup.Items
                items={[
                  { value: 'Day', label: 'Day' },
                  { value: 'Week', label: 'Week', disabled: true },
                  { value: 'Month', label: 'Month' },
                ]}
              />
            </SegmentGroup.Root>
          </HStack>
          <HStack gap="3">
            <Text width="20" textStyle="sm" color="fg.muted">
              fitted
            </Text>
            <SegmentGroup.Root defaultValue="Month" fitted aria-label="Period (fitted)">
              <SegmentGroup.Indicator />
              <SegmentGroup.Items items={[...periods]} />
            </SegmentGroup.Root>
          </HStack>
        </Stack>
      </ComponentSection>
    </ReferenceShell>
  )
}
