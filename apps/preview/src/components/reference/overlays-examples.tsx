'use client'

import {
  Button,
  CloseButton,
  Dialog,
  Drawer,
  HoverCard,
  IconButton,
  Input,
  Link,
  Menu,
  Popover,
  Portal,
  Text,
  Tooltip,
} from '@kenmoini/ui'
import { ChevronDownIcon, InfoIcon } from 'lucide-react'
import { useState } from 'react'
import { notify, notifyTask } from '@/lib/notify'
import { Stack } from '../../../styled-system/jsx'
import { ExampleRow } from './example-row'

/** Example links stay on the page: no hash change, no scroll. */
const keepPage = (event: { preventDefault: () => void }) => event.preventDefault()

const dialogSizes = ['xs', 'sm', 'md', 'lg', 'xl', 'cover', 'full'] as const
const dialogPlacements = ['center', 'top', 'bottom'] as const
const dialogScrolls = ['inside', 'outside'] as const
const dialogMotions = [
  'scale',
  'slide-in-bottom',
  'slide-in-top',
  'slide-in-left',
  'slide-in-right',
  'none',
] as const
const drawerSizes = ['xs', 'sm', 'md', 'lg', 'xl', 'full'] as const
const drawerPlacements = ['start', 'end', 'top', 'bottom'] as const
const menuSizes = ['xs', 'sm', 'md', 'lg', 'xl'] as const
const tooltipPlacements = ['top', 'right', 'bottom', 'left'] as const
const filler = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12] as const

function DialogExample({
  label,
  long,
  ...recipe
}: Readonly<{
  label: string
  long?: boolean
  size?: (typeof dialogSizes)[number]
  placement?: (typeof dialogPlacements)[number]
  scrollBehavior?: (typeof dialogScrolls)[number]
  motionPreset?: (typeof dialogMotions)[number]
}>) {
  // Done is a plain button that closes through state: the close trigger slot is drawn as the corner
  // close button, so it holds the X and nothing else.
  const [open, setOpen] = useState(false)
  return (
    <Dialog.Root open={open} onOpenChange={(details) => setOpen(details.open)} {...recipe}>
      <Dialog.Trigger asChild>
        <Button variant="outline" size="sm">{`Open dialog (${label})`}</Button>
      </Dialog.Trigger>
      <Portal>
        <Dialog.Backdrop />
        <Dialog.Positioner>
          <Dialog.Content>
            <Dialog.Header pe="12">
              <Dialog.Title>{`Dialog (${label})`}</Dialog.Title>
              <Dialog.Description>A dialog holds focus until it is closed.</Dialog.Description>
            </Dialog.Header>
            <Dialog.Body>
              <Text>This is the dialog body.</Text>
              {long &&
                filler.map((line) => (
                  <Text key={line} color="fg.muted">
                    {`Line ${line} of a body long enough to scroll.`}
                  </Text>
                ))}
            </Dialog.Body>
            <Dialog.Footer>
              <Button variant="outline" onClick={() => setOpen(false)}>
                Done
              </Button>
            </Dialog.Footer>
            <Dialog.CloseTrigger asChild>
              <CloseButton size="sm" />
            </Dialog.CloseTrigger>
          </Dialog.Content>
        </Dialog.Positioner>
      </Portal>
    </Dialog.Root>
  )
}

export function DialogExamples() {
  return (
    <Stack gap="6">
      <ExampleRow label="Sizes">
        {dialogSizes.map((size) => (
          <DialogExample key={size} label={size} size={size} />
        ))}
      </ExampleRow>
      <ExampleRow label="Placements">
        {dialogPlacements.map((placement) => (
          <DialogExample key={placement} label={`placement ${placement}`} placement={placement} />
        ))}
      </ExampleRow>
      <ExampleRow label="Scroll behaviour">
        {dialogScrolls.map((scrollBehavior) => (
          <DialogExample
            key={scrollBehavior}
            label={`scroll ${scrollBehavior}`}
            scrollBehavior={scrollBehavior}
            long
          />
        ))}
      </ExampleRow>
      <ExampleRow label="Motion presets">
        {dialogMotions.map((motionPreset) => (
          <DialogExample
            key={motionPreset}
            label={`motion ${motionPreset}`}
            motionPreset={motionPreset}
          />
        ))}
      </ExampleRow>
    </Stack>
  )
}

function DrawerExample({
  label,
  ...recipe
}: Readonly<{
  label: string
  size?: (typeof drawerSizes)[number]
  placement?: (typeof drawerPlacements)[number]
}>) {
  // As in the dialog: Done closes through state, and the close trigger is the corner X.
  const [open, setOpen] = useState(false)
  return (
    <Drawer.Root open={open} onOpenChange={(details) => setOpen(details.open)} {...recipe}>
      <Drawer.Trigger asChild>
        <Button variant="outline" size="sm">{`Open drawer (${label})`}</Button>
      </Drawer.Trigger>
      <Portal>
        <Drawer.Backdrop />
        <Drawer.Positioner>
          <Drawer.Content>
            <Drawer.Header pe="12">
              <Drawer.Title>{`Drawer (${label})`}</Drawer.Title>
              <Drawer.Description>A drawer slides in from the edge.</Drawer.Description>
            </Drawer.Header>
            <Drawer.Body>
              <Text>This is the drawer body.</Text>
            </Drawer.Body>
            {/* At the start, so the preview panel's floating trigger (bottom end) does not cover Done. */}
            <Drawer.Footer justifyContent="flex-start">
              <Button variant="outline" onClick={() => setOpen(false)}>
                Done
              </Button>
            </Drawer.Footer>
            <Drawer.CloseTrigger asChild>
              <CloseButton size="sm" />
            </Drawer.CloseTrigger>
          </Drawer.Content>
        </Drawer.Positioner>
      </Portal>
    </Drawer.Root>
  )
}

export function DrawerExamples() {
  return (
    <Stack gap="6">
      <ExampleRow label="Sizes">
        {drawerSizes.map((size) => (
          <DrawerExample key={size} label={size} size={size} />
        ))}
      </ExampleRow>
      <ExampleRow label="Placements">
        {drawerPlacements.map((placement) => (
          <DrawerExample key={placement} label={`placement ${placement}`} placement={placement} />
        ))}
      </ExampleRow>
    </Stack>
  )
}

export function PopoverExamples() {
  // Done is a plain footer button that closes through state (Ark then returns focus to the
  // trigger): the close trigger slot is drawn in the corner and named "close".
  const [open, setOpen] = useState(false)
  return (
    <ExampleRow label="Popovers">
      <Popover.Root open={open} onOpenChange={(details) => setOpen(details.open)}>
        <Popover.Trigger asChild>
          <Button variant="outline" size="sm">
            Open popover
          </Button>
        </Popover.Trigger>
        <Portal>
          <Popover.Positioner>
            <Popover.Content>
              <Popover.Arrow>
                <Popover.ArrowTip />
              </Popover.Arrow>
              <Popover.Header>
                <Popover.Title>Dimensions</Popover.Title>
                <Popover.Description>Set the width of the layer.</Popover.Description>
              </Popover.Header>
              <Popover.Body>
                <Input aria-label="Width (popover)" defaultValue="100%" />
              </Popover.Body>
              <Popover.Footer>
                <Button variant="outline" size="sm" onClick={() => setOpen(false)}>
                  Done
                </Button>
              </Popover.Footer>
            </Popover.Content>
          </Popover.Positioner>
        </Portal>
      </Popover.Root>
      <Popover.Root positioning={{ placement: 'right' }}>
        <Popover.Trigger asChild>
          <Button variant="outline" size="sm">
            Open popover (right)
          </Button>
        </Popover.Trigger>
        <Portal>
          <Popover.Positioner>
            <Popover.Content>
              <Popover.Body>
                <Popover.Title>Notifications</Popover.Title>
                <Popover.Description>You are all caught up.</Popover.Description>
              </Popover.Body>
            </Popover.Content>
          </Popover.Positioner>
        </Portal>
      </Popover.Root>
    </ExampleRow>
  )
}

export function HoverCardExamples() {
  return (
    <ExampleRow label="Hover or focus the link">
      <HoverCard.Root>
        <HoverCard.Trigger asChild>
          <Link href="#" onClick={keepPage}>
            @kemo
          </Link>
        </HoverCard.Trigger>
        <Portal>
          <HoverCard.Positioner>
            <HoverCard.Content>
              <HoverCard.Arrow>
                <HoverCard.ArrowTip />
              </HoverCard.Arrow>
              <Stack gap="1">
                <Text fontWeight="medium">Kemo</Text>
                <Text textStyle="sm" color="fg.muted">
                  Design system maintainer.
                </Text>
              </Stack>
            </HoverCard.Content>
          </HoverCard.Positioner>
        </Portal>
      </HoverCard.Root>
    </ExampleRow>
  )
}

export function TooltipExamples() {
  return (
    <Stack gap="6">
      <ExampleRow label="Placements">
        {tooltipPlacements.map((placement) => (
          <Tooltip
            key={placement}
            content={`Tooltip on the ${placement}`}
            positioning={{ placement }}
            openDelay={0}
          >
            <Button variant="outline" size="sm">{`Tooltip (${placement})`}</Button>
          </Tooltip>
        ))}
      </ExampleRow>
      <ExampleRow label="With an arrow">
        <Tooltip content="Why this matters" showArrow openDelay={0}>
          <IconButton variant="outline" size="sm" aria-label="More information">
            <InfoIcon />
          </IconButton>
        </Tooltip>
      </ExampleRow>
    </Stack>
  )
}

function MenuExample({ size }: Readonly<{ size: (typeof menuSizes)[number] }>) {
  return (
    <Menu.Root size={size}>
      <Menu.Trigger asChild>
        <Button variant="outline" size="sm">
          {`Menu (${size})`}
          <ChevronDownIcon />
        </Button>
      </Menu.Trigger>
      <Portal>
        <Menu.Positioner>
          <Menu.Content>
            <Menu.Item value="edit">Edit</Menu.Item>
            <Menu.Item value="duplicate">Duplicate</Menu.Item>
            <Menu.Item value="archive" disabled>
              Archive
            </Menu.Item>
            <Menu.Separator />
            <Menu.Item value="delete" color="red.11">
              Delete
            </Menu.Item>
          </Menu.Content>
        </Menu.Positioner>
      </Portal>
    </Menu.Root>
  )
}

function ChoiceMenu() {
  const [showHidden, setShowHidden] = useState(true)
  const [sort, setSort] = useState('name')
  return (
    <Menu.Root>
      <Menu.Trigger asChild>
        <Button variant="outline" size="sm">
          Menu (choices)
          <ChevronDownIcon />
        </Button>
      </Menu.Trigger>
      <Portal>
        <Menu.Positioner>
          <Menu.Content>
            <Menu.ItemGroup>
              <Menu.ItemGroupLabel>View</Menu.ItemGroupLabel>
              <Menu.CheckboxItem
                value="hidden"
                checked={showHidden}
                onCheckedChange={setShowHidden}
              >
                <Menu.ItemText>Show hidden files</Menu.ItemText>
                <Menu.ItemIndicator />
              </Menu.CheckboxItem>
            </Menu.ItemGroup>
            <Menu.Separator />
            <Menu.RadioItemGroup value={sort} onValueChange={(details) => setSort(details.value)}>
              <Menu.ItemGroupLabel>Sort by</Menu.ItemGroupLabel>
              {['name', 'size', 'date'].map((value) => (
                <Menu.RadioItem key={value} value={value}>
                  <Menu.ItemText>{value}</Menu.ItemText>
                  <Menu.ItemIndicator />
                </Menu.RadioItem>
              ))}
            </Menu.RadioItemGroup>
          </Menu.Content>
        </Menu.Positioner>
      </Portal>
    </Menu.Root>
  )
}

export function MenuExamples() {
  return (
    <Stack gap="6">
      <ExampleRow label="Sizes">
        {menuSizes.map((size) => (
          <MenuExample key={size} size={size} />
        ))}
      </ExampleRow>
      <ExampleRow label="Checkbox and radio items">
        <ChoiceMenu />
      </ExampleRow>
    </Stack>
  )
}

export function ToastExamples() {
  return (
    <Stack gap="6">
      <ExampleRow label="Types">
        <Button
          variant="outline"
          size="sm"
          onClick={() => notify({ title: 'Heads up', description: 'This is an info toast.' })}
        >
          Info toast
        </Button>
        <Button
          variant="outline"
          size="sm"
          onClick={() =>
            notify({
              title: 'Changes saved',
              description: 'Your settings are up to date.',
              type: 'success',
            })
          }
        >
          Success toast
        </Button>
        <Button
          variant="outline"
          size="sm"
          onClick={() =>
            notify({ title: 'Almost full', description: 'Storage is at 90%.', type: 'warning' })
          }
        >
          Warning toast
        </Button>
        <Button
          variant="outline"
          size="sm"
          onClick={() =>
            notify({ title: 'Upload failed', description: 'Try again in a moment.', type: 'error' })
          }
        >
          Error toast
        </Button>
      </ExampleRow>
      <ExampleRow label="Loading">
        <Button
          variant="outline"
          size="sm"
          onClick={() =>
            // notifyTask rethrows after its error toast; the toast has said it all.
            notifyTask(new Promise<void>((resolve) => setTimeout(resolve, 2000)), {
              loading: 'Deploying',
              success: 'Deployed',
              error: 'Deploy failed',
            }).catch(() => {})
          }
        >
          Loading toast
        </Button>
      </ExampleRow>
    </Stack>
  )
}
