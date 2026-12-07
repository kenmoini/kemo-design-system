'use client'
import { Portal } from '@ark-ui/react/portal'
import { MenuIcon } from 'lucide-react'
import { useEffect, useState, type ReactNode } from 'react'
import { Stack } from '../../../styled-system/jsx'
import { css } from '../../../styled-system/css'
import { HostLink } from '../../components/host-link/host-link'
import { CloseButton, Drawer, IconButton } from '../../components/ui'
import type { LinkComponent } from '../../lib/link-component'
import type { SiteNavItem } from './site-layout'
import { MEDIA_MD, useMediaQuery } from '../app-shell/use-media-query'

const menuLink = css({
  display: 'flex',
  alignItems: 'center',
  minH: '12',
  px: '3',
  textStyle: 'md',
  color: 'fg.muted',
  textDecoration: 'none',
  rounded: 'l1',
  _hover: { bg: 'gray.surface.bg.hover', color: 'fg.default' },
  // Inside the row, as `SideNav`'s links: the rows sit a pixel apart.
  focusVisibleRing: 'inside',
  '&[aria-current=page]': { bg: 'gray.subtle.bg', color: 'fg.default', fontWeight: 'medium' },
})

const header = css({
  h: '14',
  // The recipe's `flex: 0` is a zero basis in a column, which would make `h` inert.
  flex: 'none',
  flexDirection: 'row',
  alignItems: 'center',
  justifyContent: 'space-between',
  py: '0',
  ps: '4',
  pe: '3',
  borderBottomWidth: '1px',
  borderColor: 'border',
})
const title = css({ textStyle: 'sm', fontWeight: 'semibold' })
const body = css({ flex: '1', minH: '0', overflowY: 'auto', alignItems: 'stretch', p: '2' })
const footer = css({
  flexShrink: '0',
  flexDirection: 'column',
  alignItems: 'stretch',
  gap: '2',
  p: '3',
  borderTopWidth: '1px',
  borderColor: 'border',
})

/** The phone menu of `SiteLayout`: a button at the end of the bar and the drawer it opens. */
export function SiteMenu({
  nav,
  navLabel,
  menuActions,
  linkComponent,
}: {
  nav: SiteNavItem[]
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
        variant="outline"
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
              <Drawer.Header className={header}>
                <Drawer.Title className={title}>Menu</Drawer.Title>
                <Drawer.CloseTrigger asChild>
                  <CloseButton variant="outline" size="sm" aria-label="Close menu" pos="static" />
                </Drawer.CloseTrigger>
              </Drawer.Header>
              <Drawer.Body className={body}>
                {nav.length > 0 ? (
                  <Stack as="nav" aria-label={navLabel} gap="px" align="stretch" w="full">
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
                <Drawer.Footer className={footer}>
                  <Stack
                    gap="2"
                    w="full"
                    align="stretch"
                    css={{ '& > *': { width: 'full' } }}
                    // A link in the foot closes the menu too, as the nav links do: on a same-page
                    // link, or under a layout that outlives the navigation, it would stay open.
                    onClick={(event) => {
                      if ((event.target as Element).closest('a')) setOpen(false)
                    }}
                  >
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
