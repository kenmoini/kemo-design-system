'use client'

import { Breadcrumb, IconButton, Pagination, Tabs, Text } from '@kenmoini/ui'
import { ChevronLeftIcon, ChevronRightIcon, EllipsisIcon } from 'lucide-react'
import { Stack } from '../../../styled-system/jsx'
import { ExampleRow } from './example-row'

/** Example links stay on the page: no hash change, no scroll. */
const keepPage = (event: { preventDefault: () => void }) => event.preventDefault()

const tabVariants = ['line', 'subtle', 'enclosed'] as const
const tabSizes = ['xs', 'sm', 'md', 'lg'] as const
const crumbVariants = ['underline', 'plain'] as const
const crumbSizes = ['xs', 'sm', 'md', 'lg'] as const

function TabsExample({
  label,
  variant,
  size,
  fitted,
}: Readonly<{
  label: string
  variant?: (typeof tabVariants)[number]
  size?: (typeof tabSizes)[number]
  fitted?: boolean
}>) {
  return (
    <Tabs.Root defaultValue="overview" variant={variant} size={size} fitted={fitted} width="80">
      <Tabs.List aria-label={label}>
        <Tabs.Trigger value="overview">Overview</Tabs.Trigger>
        <Tabs.Trigger value="activity">Activity</Tabs.Trigger>
        <Tabs.Trigger value="settings">Settings</Tabs.Trigger>
        <Tabs.Indicator />
      </Tabs.List>
      <Tabs.Content value="overview">{`${label}: overview panel`}</Tabs.Content>
      <Tabs.Content value="activity">{`${label}: activity panel`}</Tabs.Content>
      <Tabs.Content value="settings">{`${label}: settings panel`}</Tabs.Content>
    </Tabs.Root>
  )
}

export function TabsExamples() {
  return (
    <Stack gap="6">
      <ExampleRow label="Variants">
        {tabVariants.map((variant) => (
          <TabsExample key={variant} label={`Tabs (${variant})`} variant={variant} />
        ))}
      </ExampleRow>
      <ExampleRow label="Sizes">
        {tabSizes.map((size) => (
          <TabsExample key={size} label={`Tabs (${size})`} size={size} />
        ))}
      </ExampleRow>
      <ExampleRow label="Fitted">
        <TabsExample label="Tabs (fitted)" fitted />
      </ExampleRow>
    </Stack>
  )
}

function BreadcrumbExample({
  label,
  variant,
  size,
  collapsed,
}: Readonly<{
  label: string
  variant?: (typeof crumbVariants)[number]
  size?: (typeof crumbSizes)[number]
  collapsed?: boolean
}>) {
  return (
    <Breadcrumb.Root aria-label={label} variant={variant} size={size}>
      <Breadcrumb.List>
        <Breadcrumb.Item>
          <Breadcrumb.Link href="#" onClick={keepPage}>
            Home
          </Breadcrumb.Link>
        </Breadcrumb.Item>
        <Breadcrumb.Separator />
        {collapsed ? (
          <>
            <Breadcrumb.Ellipsis />
            <Breadcrumb.Separator />
          </>
        ) : (
          <>
            <Breadcrumb.Item>
              <Breadcrumb.Link href="#" onClick={keepPage}>
                Projects
              </Breadcrumb.Link>
            </Breadcrumb.Item>
            <Breadcrumb.Separator />
          </>
        )}
        <Breadcrumb.Item>
          <Breadcrumb.Link href="#" onClick={keepPage} aria-current="page">
            Design system
          </Breadcrumb.Link>
        </Breadcrumb.Item>
      </Breadcrumb.List>
    </Breadcrumb.Root>
  )
}

export function BreadcrumbExamples() {
  return (
    <Stack gap="6">
      <ExampleRow label="Variants">
        {crumbVariants.map((variant) => (
          <BreadcrumbExample key={variant} label={`Breadcrumb (${variant})`} variant={variant} />
        ))}
      </ExampleRow>
      <ExampleRow label="Sizes">
        {crumbSizes.map((size) => (
          <BreadcrumbExample key={size} label={`Breadcrumb (${size})`} size={size} />
        ))}
      </ExampleRow>
      <ExampleRow label="Collapsed">
        <BreadcrumbExample label="Breadcrumb (collapsed)" collapsed />
      </ExampleRow>
    </Stack>
  )
}

function PaginationExample({
  label,
  count,
  defaultPage,
}: Readonly<{ label: string; count: number; defaultPage: number }>) {
  return (
    <Stack gap="2">
      <Text textStyle="sm" color="fg.subtle">
        {label}
      </Text>
      <Pagination.Root
        count={count}
        pageSize={10}
        defaultPage={defaultPage}
        siblingCount={1}
        translations={{
          rootLabel: `Pagination (${label})`,
          prevTriggerLabel: `Previous page (${label})`,
          nextTriggerLabel: `Next page (${label})`,
          itemLabel: (details) => `Page ${details.page} (${label})`,
        }}
        display="flex"
        flexWrap="wrap"
        gap="1"
        alignItems="center"
      >
        <Pagination.PrevTrigger asChild>
          <IconButton variant="plain" size="sm">
            <ChevronLeftIcon />
          </IconButton>
        </Pagination.PrevTrigger>
        <Pagination.Items
          ellipsis={
            <IconButton as="span" variant="plain" size="sm">
              <EllipsisIcon />
            </IconButton>
          }
          render={(page) => (
            <IconButton variant={page.selected ? 'outline' : 'plain'} size="sm">
              {page.value}
            </IconButton>
          )}
        />
        <Pagination.NextTrigger asChild>
          <IconButton variant="plain" size="sm">
            <ChevronRightIcon />
          </IconButton>
        </Pagination.NextTrigger>
      </Pagination.Root>
    </Stack>
  )
}

export function PaginationExamples() {
  return (
    <ExampleRow label="Pages">
      <PaginationExample label="many pages" count={200} defaultPage={8} />
      <PaginationExample label="first page" count={50} defaultPage={1} />
      <PaginationExample label="last page" count={30} defaultPage={3} />
    </ExampleRow>
  )
}
