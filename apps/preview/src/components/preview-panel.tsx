'use client'
import { CloseButton, Drawer, Heading, IconButton, Link } from '@kenmoini/ui'
import { PanelRightOpenIcon } from 'lucide-react'
import NextLink from 'next/link'
import { type ReactNode, useEffect, useState } from 'react'
import { Stack } from '../../styled-system/jsx'
import { useCurrentPath } from '@/lib/current-path'
import { type PanelRoute, panelSections } from '@/lib/panel-sections'
import { ThemeToggle } from './theme-toggle'

// A modal dialog or drawer other than the panel itself. Ark sets aria-modal="true" on a modal's
// content; the auth pages' always-open drawer is not modal, so it does not match.
const OTHER_MODAL = '[aria-modal="true"]:not([data-preview-panel])'

/** True while a modal other than the panel is open anywhere in the document. */
function useOtherModalOpen(): boolean {
  const [modalOpen, setModalOpen] = useState(false)
  useEffect(() => {
    const update = () => setModalOpen(document.querySelector(OTHER_MODAL) !== null)
    update()
    const observer = new MutationObserver(update)
    observer.observe(document.body, {
      subtree: true,
      childList: true,
      attributes: true,
      attributeFilter: ['aria-modal'],
    })
    return () => observer.disconnect()
  }, [])
  return modalOpen
}

export function PreviewPanel() {
  const modalOpen = useOtherModalOpen()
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
          // The trigger would cover the last button of a modal's footer, so it steps aside.
          display={modalOpen ? 'none' : undefined}
          boxShadow="lg"
          aria-label="Open preview panel"
          data-testid="preview-panel-trigger"
        >
          <PanelRightOpenIcon />
        </IconButton>
      </Drawer.Trigger>
      <Drawer.Backdrop />
      <Drawer.Positioner>
        <Drawer.Content data-preview-panel>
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
