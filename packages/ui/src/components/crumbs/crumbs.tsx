import { Fragment } from 'react'
import { Breadcrumb } from '../ui'
import type { LinkComponent } from '../../lib/link-component'
import { HostLink } from '../host-link/host-link'

export interface CrumbsProps {
  items: { label: string; href?: string }[]
  linkComponent?: LinkComponent
  /** false: a trail of ancestors only; every item with an href is a link and none is current. */
  currentIsLast?: boolean
  /** Lets a long trail wrap onto further lines. */
  wrap?: boolean
}

export function Crumbs({ items, linkComponent, currentIsLast = true, wrap = false }: CrumbsProps) {
  return (
    <Breadcrumb.Root aria-label="Breadcrumb">
      <Breadcrumb.List flexWrap={wrap ? 'wrap' : undefined}>
        {items.map((item, i) => {
          const last = currentIsLast && i === items.length - 1
          return (
            <Fragment key={i}>
              {i > 0 ? <Breadcrumb.Separator /> : null}
              <Breadcrumb.Item>
                {item.href && !last ? (
                  <Breadcrumb.Link asChild>
                    <HostLink as={linkComponent} href={item.href}>
                      {item.label}
                    </HostLink>
                  </Breadcrumb.Link>
                ) : (
                  <span aria-current={last ? 'page' : undefined}>{item.label}</span>
                )}
              </Breadcrumb.Item>
            </Fragment>
          )
        })}
      </Breadcrumb.List>
    </Breadcrumb.Root>
  )
}
