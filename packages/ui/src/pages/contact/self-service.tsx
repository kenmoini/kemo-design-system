import { useId } from 'react'
import { styled } from '../../../styled-system/jsx'
import { FaqAccordion, MarketingSection } from '../../components/marketing'
import type { LinkComponent } from '../../lib/link-component'
import { ContactForm } from './contact-form'
import { contactLabels } from './content'
import { ActionLink, HeadingBlock, HubNote, SectionTitle } from './parts'
import type { ContactContent, ContactFormProps } from './types'

type SelfServiceProps = {
  content: ContactContent
  form: Omit<ContactFormProps, 'topicControl' | 'topics'>
  linkComponent?: LinkComponent
}

/**
 * Layout C: the heading, three shortcut cards, the form beside the FAQ (two columns from `lg`),
 * then the hubs as a strip under a visually hidden `h2`. The form is named by its heading, or by
 * `labels.form` without one.
 */
export function SelfService({ content, form, linkComponent }: SelfServiceProps) {
  const { heading, topics, shortcuts, formHeading, faq, hubs } = content
  const hasShortcuts = shortcuts !== undefined && shortcuts.length > 0
  const hasFaq = faq !== undefined && faq.items.length > 0
  const hasHubs = hubs !== undefined && hubs.items.length > 0
  const formHeadingId = useId()
  return (
    <>
      <MarketingSection>
        <styled.div maxW="40rem">
          <HeadingBlock heading={heading} />
        </styled.div>
        {hasShortcuts ? (
          <styled.ul
            role="list"
            listStyle="none"
            m="0"
            p="0"
            mt="7"
            display="grid"
            gridTemplateColumns={{ base: 'minmax(0, 1fr)', md: 'repeat(3, minmax(0, 1fr))' }}
            gap="3"
          >
            {shortcuts.map((card, index) => (
              <styled.li
                key={`${index}-${card.title}`}
                display={{ base: 'grid', md: 'flex' }}
                flexDirection="column"
                gridTemplateColumns={card.icon ? '2.25rem minmax(0, 1fr)' : 'minmax(0, 1fr)'}
                columnGap="3"
                rowGap="2"
                alignItems={{ base: 'center', md: 'stretch' }}
                bg="gray.surface.bg"
                borderWidth="1px"
                borderColor="border"
                borderRadius="l3"
                p={{ base: '4', md: '5' }}
              >
                {card.icon ? (
                  <styled.span
                    aria-hidden="true"
                    display="grid"
                    placeItems="center"
                    w="9"
                    h="9"
                    borderRadius="l1"
                    bg="gray.subtle.bg"
                    _icon={{ boxSize: '4.5' }}
                    mb={{ base: '0', md: '1' }}
                  >
                    {card.icon}
                  </styled.span>
                ) : null}
                <styled.b textStyle="md" fontWeight="semibold">
                  {card.title}
                </styled.b>
                <styled.span textStyle="sm" color="fg.muted" flex="1" gridColumn="1 / -1">
                  {card.description}
                </styled.span>
                <styled.span textStyle="sm" fontWeight="medium" gridColumn="1 / -1">
                  <ActionLink action={card.action} linkComponent={linkComponent} />
                </styled.span>
              </styled.li>
            ))}
          </styled.ul>
        ) : null}
      </MarketingSection>
      <MarketingSection mt={{ base: '10', md: '12' }}>
        <styled.div
          display="grid"
          gridTemplateColumns={{ base: 'minmax(0, 1fr)', lg: 'minmax(0, 1.2fr) minmax(0, 1fr)' }}
          columnGap="10"
          rowGap="10"
          alignItems="start"
        >
          <div>
            {formHeading ? (
              <styled.div mb="4">
                <SectionTitle size="xl" id={formHeadingId}>
                  {formHeading.title}
                </SectionTitle>
                {formHeading.description ? (
                  <styled.p textStyle="sm" color="fg.muted" mt="1" mb="0">
                    {formHeading.description}
                  </styled.p>
                ) : null}
              </styled.div>
            ) : null}
            <ContactForm
              topics={topics}
              topicControl="select"
              {...form}
              aria-labelledby={formHeading ? formHeadingId : undefined}
              aria-label={formHeading ? undefined : (form.labels?.form ?? contactLabels.form)}
            />
          </div>
          {hasFaq ? (
            <div>
              <styled.div mb="3">
                <SectionTitle size="xl">{faq.title}</SectionTitle>
              </styled.div>
              <FaqAccordion items={faq.items} />
            </div>
          ) : null}
        </styled.div>
      </MarketingSection>
      {hasHubs ? (
        <MarketingSection mt={{ base: '9', md: '10' }}>
          <styled.h2 srOnly>{hubs.title}</styled.h2>
          <styled.ul
            role="list"
            listStyle="none"
            m="0"
            p="0"
            display="grid"
            gridTemplateColumns={{ base: 'minmax(0, 1fr)', md: 'repeat(3, minmax(0, 1fr))' }}
            gap={{ base: '4', md: '5' }}
          >
            {hubs.items.map((hub, index) => (
              <styled.li
                key={`${index}-${hub.city}`}
                borderTopWidth="2px"
                borderColor="fg.default"
                pt="3"
              >
                <styled.b display="block" textStyle="md" fontWeight="semibold">
                  {hub.city}
                </styled.b>
                <styled.span display="block" textStyle="sm" color="fg.muted">
                  {hub.days ? `${hub.hours}, ${hub.days}` : hub.hours}
                </styled.span>
              </styled.li>
            ))}
          </styled.ul>
          {hubs.note ? <HubNote>{hubs.note}</HubNote> : null}
        </MarketingSection>
      ) : null}
    </>
  )
}
