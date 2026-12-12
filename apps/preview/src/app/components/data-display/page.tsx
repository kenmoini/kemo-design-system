import type { Metadata } from 'next'
import { ChevronLeftIcon, ChevronRightIcon, UserIcon } from 'lucide-react'
import {
  Avatar,
  Badge,
  Carousel,
  Code,
  IconButton,
  Image,
  Kbd,
  Progress,
  Table,
  Text,
} from '@kenmoini/ui'
import { ComponentSection } from '@/components/reference/component-section'
import { ClipboardExamples, DisplayValueExamples } from '@/components/reference/data-examples'
import { ExampleRow } from '@/components/reference/example-row'
import { ReferenceShell } from '@/components/reference/reference-shell'
import { withBasePath } from '@/lib/base-path'
import { Box, HStack, Stack } from '../../../../styled-system/jsx'

const badgeVariants = ['solid', 'surface', 'subtle', 'outline'] as const
const badgeSizes = ['sm', 'md', 'lg', 'xl', '2xl'] as const
const avatarSizes = ['2xs', 'xs', 'sm', 'md', 'lg', 'xl', '2xl'] as const
const avatarVariants = ['solid', 'surface', 'subtle', 'outline'] as const
const avatarShapes = ['square', 'rounded', 'full'] as const
const progressShapes = ['square', 'rounded', 'full'] as const
const progressSizes = ['xs', 'sm', 'md', 'lg', 'xl'] as const
const codeVariants = ['solid', 'surface', 'subtle', 'outline', 'plain'] as const
const kbdVariants = ['solid', 'surface', 'outline', 'subtle', 'plain'] as const
const imageFits = ['cover', 'contain', 'fill', 'none'] as const

const deployments = [
  { name: 'api', env: 'production', status: 'Healthy', duration: '1m 12s' },
  { name: 'web', env: 'production', status: 'Healthy', duration: '2m 03s' },
  { name: 'worker', env: 'staging', status: 'Degraded', duration: '48s' },
  { name: 'docs', env: 'preview', status: 'Healthy', duration: '37s' },
  { name: 'billing', env: 'production', status: 'Failed', duration: '3m 26s' },
  { name: 'search', env: 'staging', status: 'Healthy', duration: '1m 40s' },
  { name: 'mailer', env: 'preview', status: 'Healthy', duration: '29s' },
  { name: 'auth', env: 'production', status: 'Healthy', duration: '1m 55s' },
]

const slides = [
  { src: withBasePath('/reference/slide-1.svg'), alt: 'Blue sky over dark hills with a pale sun' },
  {
    src: withBasePath('/reference/slide-2.svg'),
    alt: 'Orange dusk over dark hills with a pale sun',
  },
  { src: withBasePath('/reference/slide-3.svg'), alt: 'Green sky over dark hills with a pale sun' },
]

interface DeploymentTableProps {
  label: string
  rows?: number
  variant?: 'surface' | 'plain'
  striped?: boolean
  interactive?: boolean
  columnBorder?: boolean
  stickyHeader?: boolean
}

function DeploymentTable({ label, rows = 4, ...variants }: Readonly<DeploymentTableProps>) {
  return (
    <Box
      width="full"
      maxWidth="2xl"
      borderWidth="1px"
      borderRadius="l2"
      overflow="auto"
      maxHeight={variants.stickyHeader ? '56' : undefined}
    >
      <Table.Root size="md" aria-label={label} {...variants}>
        <Table.Head>
          <Table.Row>
            <Table.Header>Service</Table.Header>
            <Table.Header>Environment</Table.Header>
            <Table.Header>Status</Table.Header>
            <Table.Header>Duration</Table.Header>
          </Table.Row>
        </Table.Head>
        <Table.Body>
          {deployments.slice(0, rows).map((row) => (
            <Table.Row key={row.name}>
              <Table.Cell>{row.name}</Table.Cell>
              <Table.Cell>{row.env}</Table.Cell>
              <Table.Cell>{row.status}</Table.Cell>
              <Table.Cell>{row.duration}</Table.Cell>
            </Table.Row>
          ))}
        </Table.Body>
      </Table.Root>
    </Box>
  )
}

export const metadata: Metadata = { title: 'Data · Components' }

export default function DataDisplayPage() {
  return (
    <ReferenceShell group="data-display">
      <ComponentSection title="Table">
        <Stack gap="5">
          <ExampleRow label="Surface variant (the default)">
            <DeploymentTable label="Deployments (surface)" variant="surface" />
          </ExampleRow>
          <ExampleRow label="Plain variant">
            <DeploymentTable label="Deployments (plain)" variant="plain" />
          </ExampleRow>
          <ExampleRow label="Striped">
            <DeploymentTable label="Deployments (striped)" striped />
          </ExampleRow>
          <ExampleRow label="Interactive (rows highlight on hover)">
            <DeploymentTable label="Deployments (interactive)" interactive />
          </ExampleRow>
          <ExampleRow label="Column borders">
            <DeploymentTable label="Deployments (column borders)" columnBorder />
          </ExampleRow>
          <ExampleRow label="Sticky header (scrolls inside its frame)">
            <DeploymentTable label="Deployments (sticky header)" rows={8} stickyHeader />
          </ExampleRow>
        </Stack>
      </ComponentSection>
      <ComponentSection title="Badge">
        <Stack gap="4">
          <ExampleRow label="Variants">
            {badgeVariants.map((variant) => (
              <Badge key={variant} variant={variant}>
                {variant}
              </Badge>
            ))}
          </ExampleRow>
          <ExampleRow label="Sizes">
            {badgeSizes.map((size) => (
              <Badge key={size} size={size}>
                {size}
              </Badge>
            ))}
          </ExampleRow>
          <ExampleRow label="Colors">
            <Badge colorPalette="gray">gray</Badge>
            <Badge colorPalette="blue">blue</Badge>
            <Badge colorPalette="green">green</Badge>
            <Badge colorPalette="orange">orange</Badge>
            <Badge colorPalette="red">red</Badge>
          </ExampleRow>
        </Stack>
      </ComponentSection>
      <ComponentSection title="Avatar">
        <Stack gap="4">
          <ExampleRow label="Sizes">
            {avatarSizes.map((size) => (
              <Avatar.Root key={size} size={size} shape="full">
                <Avatar.Fallback name="Ada Lovelace" />
              </Avatar.Root>
            ))}
            <Box width="20" height="20">
              <Avatar.Root size="full" shape="full">
                <Avatar.Fallback name="Full size" />
              </Avatar.Root>
            </Box>
          </ExampleRow>
          <ExampleRow label="Variants">
            {avatarVariants.map((variant) => (
              <Avatar.Root key={variant} variant={variant} shape="full">
                <Avatar.Fallback name="Grace Hopper" />
              </Avatar.Root>
            ))}
          </ExampleRow>
          <ExampleRow label="Shapes">
            {avatarShapes.map((shape) => (
              <Avatar.Root key={shape} shape={shape} size="lg">
                <Avatar.Fallback name="Alan Turing" />
              </Avatar.Root>
            ))}
          </ExampleRow>
          <ExampleRow label="Fallbacks (initials, generic icon, custom, picture)">
            <Avatar.Root shape="full">
              <Avatar.Fallback name="Ada Lovelace" />
            </Avatar.Root>
            <Avatar.Root shape="full">
              <Avatar.Fallback />
            </Avatar.Root>
            <Avatar.Root shape="full">
              <Avatar.Fallback>
                <UserIcon aria-label="Guest" />
              </Avatar.Fallback>
            </Avatar.Root>
            <Avatar.Root shape="full">
              <Avatar.Fallback name="Picture" />
              <Avatar.Image src={withBasePath('/reference/slide-1.svg')} alt="Landscape avatar" />
            </Avatar.Root>
          </ExampleRow>
        </Stack>
      </ComponentSection>
      <ComponentSection title="Progress">
        <Stack gap="4" maxWidth="md">
          <ExampleRow label="Variants">
            {(['solid', 'subtle'] as const).map((variant) => (
              <Progress.Root key={variant} variant={variant} value={60} width="full">
                <HStack justifyContent="space-between">
                  <Progress.Label>Upload ({variant})</Progress.Label>
                  <Progress.ValueText />
                </HStack>
                <Progress.Track>
                  <Progress.Range />
                </Progress.Track>
              </Progress.Root>
            ))}
          </ExampleRow>
          <ExampleRow label="Shapes">
            {progressShapes.map((shape) => (
              <Progress.Root key={shape} shape={shape} value={45} width="full">
                <Progress.Label>Sync ({shape})</Progress.Label>
                <Progress.Track>
                  <Progress.Range />
                </Progress.Track>
              </Progress.Root>
            ))}
          </ExampleRow>
          <ExampleRow label="Sizes">
            {progressSizes.map((size) => (
              <Progress.Root key={size} size={size} value={70} width="full">
                <Progress.Label>Build ({size})</Progress.Label>
                <Progress.Track>
                  <Progress.Range />
                </Progress.Track>
              </Progress.Root>
            ))}
          </ExampleRow>
          <ExampleRow label="Striped, animated and indeterminate">
            <Progress.Root striped value={55} width="full">
              <Progress.Label>Import (striped)</Progress.Label>
              <Progress.Track>
                <Progress.Range />
              </Progress.Track>
            </Progress.Root>
            <Progress.Root striped animated value={55} width="full">
              <Progress.Label>Import (striped, animated)</Progress.Label>
              <Progress.Track>
                <Progress.Range />
              </Progress.Track>
            </Progress.Root>
            <Progress.Root value={null} width="full">
              <Progress.Label>Waiting (indeterminate)</Progress.Label>
              <Progress.Track>
                <Progress.Range />
              </Progress.Track>
            </Progress.Root>
          </ExampleRow>
        </Stack>
      </ComponentSection>
      <ComponentSection title="Code">
        <Stack gap="4">
          <ExampleRow label="Variants">
            {codeVariants.map((variant) => (
              <Code key={variant} variant={variant}>
                {variant}
              </Code>
            ))}
          </ExampleRow>
          <ExampleRow label="Sizes">
            {(['sm', 'md', 'lg', 'xl'] as const).map((size) => (
              <Code key={size} size={size}>
                {size}
              </Code>
            ))}
          </ExampleRow>
          <ExampleRow label="Colors">
            <Code colorPalette="gray">gray</Code>
            <Code colorPalette="blue">blue</Code>
            <Code colorPalette="green">green</Code>
            <Code colorPalette="orange">orange</Code>
            <Code colorPalette="red">red</Code>
          </ExampleRow>
        </Stack>
      </ComponentSection>
      <ComponentSection title="Kbd">
        <Stack gap="4">
          <ExampleRow label="Variants">
            {kbdVariants.map((variant) => (
              <Kbd key={variant} variant={variant}>
                {variant}
              </Kbd>
            ))}
          </ExampleRow>
          <ExampleRow label="Sizes">
            {(['sm', 'md', 'lg', 'xl'] as const).map((size) => (
              <Kbd key={size} size={size}>
                {size}
              </Kbd>
            ))}
          </ExampleRow>
          <ExampleRow label="In a sentence">
            <Text>
              Press <Kbd>Ctrl</Kbd> + <Kbd>K</Kbd> to search.
            </Text>
          </ExampleRow>
        </Stack>
      </ComponentSection>
      <ComponentSection title="Display value">
        <DisplayValueExamples />
      </ComponentSection>
      <ComponentSection title="Clipboard">
        <ClipboardExamples />
      </ComponentSection>
      <ComponentSection title="Carousel">
        <Stack gap="5" maxWidth="xl">
          <ExampleRow label="Controls above, indicators between">
            <Carousel.Root slideCount={slides.length} width="full">
              <Carousel.Control>
                <Carousel.PrevTrigger asChild>
                  <IconButton variant="outline" size="sm">
                    <ChevronLeftIcon />
                  </IconButton>
                </Carousel.PrevTrigger>
                <Carousel.IndicatorGroup />
                <Carousel.NextTrigger asChild>
                  <IconButton variant="outline" size="sm">
                    <ChevronRightIcon />
                  </IconButton>
                </Carousel.NextTrigger>
              </Carousel.Control>
              <Carousel.ItemGroup>
                {slides.map((slide, index) => (
                  <Carousel.Item key={slide.src} index={index}>
                    <Image
                      src={slide.src}
                      alt={slide.alt}
                      width="full"
                      aspectRatio="16 / 9"
                      borderRadius="l2"
                    />
                  </Carousel.Item>
                ))}
              </Carousel.ItemGroup>
            </Carousel.Root>
          </ExampleRow>
          <ExampleRow label="Inline controls over the slides">
            <Carousel.Root inline slideCount={slides.length} width="full">
              <Carousel.ItemGroup>
                {slides.map((slide, index) => (
                  <Carousel.Item key={slide.src} index={index}>
                    <Image
                      src={slide.src}
                      alt={`Inline carousel: ${slide.alt}`}
                      width="full"
                      aspectRatio="16 / 9"
                      borderRadius="l2"
                    />
                  </Carousel.Item>
                ))}
              </Carousel.ItemGroup>
              <Carousel.Control>
                <Carousel.PrevTrigger asChild>
                  <IconButton variant="plain" size="xs" aria-label="Previous inline slide">
                    <ChevronLeftIcon />
                  </IconButton>
                </Carousel.PrevTrigger>
                <HStack gap="3">
                  {slides.map((slide, index) => (
                    <Carousel.Indicator
                      key={slide.src}
                      index={index}
                      aria-label={`Go to inline slide ${index + 1}`}
                    />
                  ))}
                </HStack>
                <Carousel.NextTrigger asChild>
                  <IconButton variant="plain" size="xs" aria-label="Next inline slide">
                    <ChevronRightIcon />
                  </IconButton>
                </Carousel.NextTrigger>
              </Carousel.Control>
            </Carousel.Root>
          </ExampleRow>
        </Stack>
      </ComponentSection>
      <ComponentSection title="Image">
        <Stack gap="4">
          <ExampleRow label="Fit (cover is the default)">
            {imageFits.map((fit) => (
              <Stack key={fit} gap="1" alignItems="center">
                <Image
                  src={withBasePath('/reference/slide-2.svg')}
                  alt={`Dusk landscape (${fit})`}
                  fit={fit}
                  width="32"
                  height="32"
                  borderWidth="1px"
                  borderRadius="l2"
                />
                <Text textStyle="xs" color="fg.muted">
                  {fit}
                </Text>
              </Stack>
            ))}
          </ExampleRow>
          <ExampleRow label="Align (cover, anchored left, centre and right)">
            {(['left', 'center', 'right'] as const).map((align) => (
              <Stack key={align} gap="1" alignItems="center">
                <Image
                  src={withBasePath('/reference/slide-3.svg')}
                  alt={`Green landscape (aligned ${align})`}
                  align={align}
                  width="32"
                  height="32"
                  borderRadius="l2"
                />
                <Text textStyle="xs" color="fg.muted">
                  {align}
                </Text>
              </Stack>
            ))}
          </ExampleRow>
        </Stack>
      </ComponentSection>
    </ReferenceShell>
  )
}
