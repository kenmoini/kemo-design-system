import { styled } from '../../../styled-system/jsx'
import { SiteLayout } from '../../layouts/site-layout'
import { SelfService } from './self-service'
import { SideBySide } from './side-by-side'
import type { ContactPageProps } from './types'

/**
 * The Contact page inside the site layout, in one of two layouts that share one form: `side-by-side`
 * (the form in a card beside the channels and hubs) and `self-service` (shortcuts first, then the
 * form beside a FAQ). The top bar is pinned. A section without data is left out, heading included.
 */
export function ContactPage({
  variant,
  chrome,
  content,
  onSubmit,
  defaultTopic,
  labels,
}: ContactPageProps) {
  const form = { onSubmit, defaultTopic, labels }
  const link = chrome.linkComponent
  return (
    <SiteLayout {...chrome} header="sticky">
      {/* The bottom padding is the section spacing again, between the last section and the footer. */}
      <styled.div pb={{ base: '12', md: '16' }}>
        {variant === 'side-by-side' ? (
          <SideBySide content={content} form={form} linkComponent={link} />
        ) : (
          <SelfService content={content} form={form} linkComponent={link} />
        )}
      </styled.div>
    </SiteLayout>
  )
}
