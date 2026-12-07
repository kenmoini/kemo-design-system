'use client'
import { Portal } from '@ark-ui/react/portal'
import { MenuIcon } from 'lucide-react'
import { useEffect, useState, type ReactNode } from 'react'
import { Stack } from '../../../styled-system/jsx'
import { css } from '../../../styled-system/css'
import { HostLink } from '../../components/host-link/host-link'
import { CloseButton, Drawer, IconButton } from '../../components/ui'
import type { LinkComponent } from '../../lib/link-component'
import { MEDIA_MD, useMediaQuery } from '../app-shell/use-media-query'

export type SiteMenuItem = { label: string; href: string; current?: boolean }

const menuLink = css({
  textStyle: 'md',
  color: 'fg.muted',
  textDecoration: 'none',
  py: '2',
  rounded: 'l1',
  _hover: { color: 'fg.default' },
  _focusVisible: {
    outline: '2px solid',
    outlineColor: 'colorPalette.default',
    outlineOffset: '2px',
  },
  '&[aria-current=page]': { color: 'fg.default', fontWeight: 'medium' },
})

/** The phone menu of `SiteLayout`: a button at the end of the bar and the drawer it opens. */
export function SiteMenu({
  nav,
  navLabel,
  menuActions,
  linkComponent,
}: {
  nav: SiteMenuItem[]
  navLabel: string
  menuActions?: ReactNode
  linkComponent?: LinkComponent
}) {
  const [open, setOpen] = useState(false)
  const isMd = useMediaQuery(MEDIA_MD)
  // Reaching `md` closes the drawer, since the bar shows the links itself then.
  useEffect(() => {
    if (isMd) setOpen(false)
  }, [isMd])
  return (
    <>
      <IconButton
        variant="plain"
        size="sm"
        hideFrom="md"
        aria-label="Open menu"
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => setOpen(true)}
      >
        <MenuIcon />
      </IconButton>
      <Drawer.Root
        open={open}
        onOpenChange={(details) => setOpen(details.open)}
        placement="end"
        size="xs"
      >
        <Portal>
          <Drawer.Backdrop />
          <Drawer.Positioner>
            <Drawer.Content>
              <Drawer.Header>
                <Drawer.Title>Menu</Drawer.Title>
                <Drawer.CloseTrigger asChild>
                  <CloseButton size="sm" aria-label="Close menu" />
                </Drawer.CloseTrigger>
              </Drawer.Header>
              <Drawer.Body>
                {nav.length > 0 ? (
                  <Stack as="nav" aria-label={navLabel} gap="1">
                    {nav.map((item, i) => (
                      <HostLink
                        key={`${i}:${item.href}`}
                        as={linkComponent}
                        href={item.href}
                        className={menuLink}
                        aria-current={item.current ? 'page' : undefined}
                        onClick={() => setOpen(false)}
                      >
                        {item.label}
                      </HostLink>
                    ))}
                  </Stack>
                ) : null}
              </Drawer.Body>
              {menuActions ? (
                <Drawer.Footer>
                  <Stack gap="2" w="full" css={{ '& > *': { width: 'full' } }}>
                    {menuActions}
                  </Stack>
                </Drawer.Footer>
              ) : null}
            </Drawer.Content>
          </Drawer.Positioner>
        </Portal>
      </Drawer.Root>
    </>
  )
}
