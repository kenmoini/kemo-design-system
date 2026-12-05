'use client'
import { CloseButton, Drawer, Heading, IconButton, Link } from '@kemo/ui'
import { PanelRightOpenIcon } from 'lucide-react'
import NextLink from 'next/link'
import { type ReactNode, useState } from 'react'
import { Stack } from '../../styled-system/jsx'
import { useCurrentPath } from '@/lib/current-path'
import { type PanelRoute, panelSections } from '@/lib/panel-sections'
import { ThemeToggle } from './theme-toggle'

export function PreviewPanel() {
  const pathname = useCurrentPath()
  const [open, setOpen] = useState(false)

  // Close on any navigation, including the browser's back and forward buttons. Adjusting state
  // during render (https://react.dev/learn/you-might-not-need-an-effect) avoids a setState effect.
  const [shownPathname, setShownPathname] = useState(pathname)
  if (pathname !== shownPathname) {
    setShownPathname(pathname)
    setOpen(false)
  }

  const close = () => setOpen(false)

  return (
    <Drawer.Root
      open={open}
      onOpenChange={(details) => setOpen(details.open)}
      placement="end"
      size="sm"
    >
      <Drawer.Trigger asChild>
        <IconButton
          variant="solid"
          size="lg"
          borderRadius="full"
          position="fixed"
          bottom="4"
          insetInlineEnd="4"
          // Above the auth pages' drawer (zIndex modal), which covers narrow viewports.
          zIndex="toast"
          boxShadow="lg"
          aria-label="Open preview panel"
          data-testid="preview-panel-trigger"
        >
          <PanelRightOpenIcon />
        </IconButton>
      </Drawer.Trigger>
      <Drawer.Backdrop />
      <Drawer.Positioner>
        <Drawer.Content>
          <Drawer.Header>
            <Drawer.Title>Preview</Drawer.Title>
            <Drawer.CloseTrigger asChild>
              <CloseButton />
            </Drawer.CloseTrigger>
          </Drawer.Header>
          <Drawer.Body>
            <Stack gap="8" width="full">
              <Stack as="nav" aria-label="Preview routes" gap="8" width="full">
                {panelSections.map((section) => (
                  <PanelSection key={section.title} title={section.title}>
                    <RouteList routes={section.routes} pathname={pathname} onNavigate={close} />
                  </PanelSection>
                ))}
              </Stack>
              <PanelSection title="Theme">
                <ThemeToggle />
              </PanelSection>
            </Stack>
          </Drawer.Body>
        </Drawer.Content>
      </Drawer.Positioner>
    </Drawer.Root>
  )
}

function PanelSection({ title, children }: Readonly<{ title: string; children: ReactNode }>) {
  return (
    <Stack as="section" gap="3" alignItems="flex-start">
      <Heading as="h3" textStyle="sm" color="fg.muted">
        {title}
      </Heading>
      {children}
    </Stack>
  )
}

function RouteList({
  routes,
  pathname,
  onNavigate,
}: Readonly<{ routes: PanelRoute[]; pathname: string; onNavigate: () => void }>) {
  return (
    <Stack as="ul" gap="2">
      {routes.map((route) => (
        <li key={route.href}>
          <Link
            variant="plain"
            fontWeight="normal"
            _currentPage={{ fontWeight: 'semibold' }}
            asChild
          >
            <NextLink
              href={route.href}
              aria-current={route.href === pathname ? 'page' : undefined}
              onClick={onNavigate}
            >
              {route.label}
            </NextLink>
          </Link>
        </li>
      ))}
    </Stack>
  )
}
