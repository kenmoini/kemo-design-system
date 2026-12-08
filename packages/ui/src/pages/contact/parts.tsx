import type { ReactNode } from 'react'
import { css } from '../../../styled-system/css'
import { styled } from '../../../styled-system/jsx'
import { HostLink } from '../../components/host-link/host-link'
import { Eyebrow } from '../../components/marketing/eyebrow'
import { Heading } from '../../components/ui'
import type { LinkComponent } from '../../lib/link-component'
import type { ContactAction, ContactContent } from './types'

/** The two layouts' shared parts, private to this page. */

const actionLink = css({
  color: 'fg.default',
  textDecoration: 'underline',
  textUnderlineOffset: '2px',
  rounded: 'l1',
  focusVisibleRing: 'outside',
})

const isPlainHref = (href: string) =>
  href.startsWith('mailto:') || href.startsWith('tel:') || href.startsWith('http')

/**
 * A text link. `mailto:`, `tel:` and absolute URLs are plain anchors; any other href is a site path
 * and goes through the host's link component.
 */
export function ActionLink({
  action,
  linkComponent,
  ...rest
}: {
  action: ContactAction
  linkComponent?: LinkComponent
  className?: string
}) {
  return (
    <HostLink
      as={isPlainHref(action.href) ? undefined : linkComponent}
      href={action.href}
      className={rest.className ?? actionLink}
    >
      {action.label}
    </HostLink>
  )
}

/** The eyebrow, `h1` and lede. Both layouts draw it; `Hero` is a size too large for this page. */
export function HeadingBlock({ heading }: { heading: ContactContent['heading'] }) {
  return (
    <div>
      {heading.eyebrow ? <Eyebrow>{heading.eyebrow}</Eyebrow> : null}
      <Heading
        as="h1"
        textStyle={{ base: '3xl', md: '4xl' }}
        fontWeight="semibold"
        letterSpacing="tight"
        mt={heading.eyebrow ? '1' : '0'}
      >
        {heading.title}
      </Heading>
      {heading.lede ? (
        <styled.p textStyle="md" color="fg.muted" mt="3" mb="0">
          {heading.lede}
        </styled.p>
      ) : null}
    </div>
  )
}

/** A section's `h2` in the left column of layout A (`lg`) or in layout C (`xl`). */
export function SectionTitle({ size, children }: { size: 'lg' | 'xl'; children: ReactNode }) {
  return (
    <Heading
      as="h2"
      textStyle={size === 'lg' ? 'lg' : 'xl'}
      fontWeight="semibold"
      letterSpacing="tight"
      m="0"
    >
      {children}
    </Heading>
  )
}

/** A hairline-separated list: each row is a label and a line at the start and something at the end. */
export function RowList({ children }: { children: ReactNode }) {
  return (
    <styled.ul role="list" listStyle="none" m="0" p="0">
      {children}
    </styled.ul>
  )
}

export function Row({ title, line, end }: { title: string; line?: string; end?: ReactNode }) {
  return (
    <styled.li
      display="flex"
      justifyContent="space-between"
      alignItems="baseline"
      gap="4"
      py="3"
      borderTopWidth="1px"
      borderColor="border"
      textStyle="sm"
      _first={{ borderTopWidth: '0', pt: '0' }}
    >
      <styled.p m="0">
        <styled.b display="block" fontWeight="medium" color="fg.default">
          {title}
        </styled.b>
        {line ? (
          <styled.span display="block" color="fg.muted">
            {line}
          </styled.span>
        ) : null}
      </styled.p>
      {end ? (
        <styled.span color="fg.muted" whiteSpace="nowrap">
          {end}
        </styled.span>
      ) : null}
    </styled.li>
  )
}

/** The hubs' postal line, a hint under the list or the strip. */
export function HubNote({ children }: { children: ReactNode }) {
  return (
    <styled.p textStyle="sm" color="fg.muted" mt="3" mb="0">
      {children}
    </styled.p>
  )
}
