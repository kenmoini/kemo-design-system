import { styled } from '../../../styled-system/jsx'
import { MarketingSection } from '../../components/marketing'
import type { LinkComponent } from '../../lib/link-component'
import { ContactForm } from './contact-form'
import { contactLabels } from './content'
import { ActionLink, HeadingBlock, HubNote, Row, RowList, SectionTitle } from './parts'
import type { ContactContent, ContactFormProps } from './types'

type SideBySideProps = {
  content: ContactContent
  form: Omit<ContactFormProps, 'topicControl' | 'topics'>
  linkComponent?: LinkComponent
}

/**
 * Layout A. The DOM order is the heading, the form, the channels, the hubs, so a phone and the tab
 * order reach the form before the links. From `lg` the grid puts the heading, channels and hubs in
 * the start column and the form, spanning those rows, in the end column. The form is named by
 * `labels.form`.
 */
export function SideBySide({ content, form, linkComponent }: SideBySideProps) {
  const { heading, topics, channels, hubs } = content
  const hasChannels = channels !== undefined && channels.items.length > 0
  const hasHubs = hubs !== undefined && hubs.items.length > 0
  return (
    <MarketingSection>
      <styled.div
        display="grid"
        gridTemplateColumns={{ base: 'minmax(0, 1fr)', lg: 'minmax(0, 1fr) minmax(0, 1.15fr)' }}
        gridTemplateRows={{ lg: 'auto auto 1fr' }}
        columnGap="10"
        alignItems="start"
      >
        <styled.div lg={{ gridColumn: '1', gridRowStart: '1' }}>
          <HeadingBlock heading={heading} />
        </styled.div>
        <styled.div
          mt={{ base: '7', lg: '0' }}
          bg="gray.surface.bg"
          borderWidth="1px"
          borderColor="border"
          borderRadius="l3"
          p={{ base: '5', md: '6' }}
          lg={{ gridColumn: '2', gridRowStart: '1', gridRowEnd: 'span 3' }}
        >
          <ContactForm
            topics={topics}
            topicControl="cards"
            {...form}
            aria-label={form.labels?.form ?? contactLabels.form}
          />
        </styled.div>
        {hasChannels ? (
          <styled.div mt="7" lg={{ gridColumn: '1' }}>
            <styled.div mb="3">
              <SectionTitle size="lg">{channels.title}</SectionTitle>
            </styled.div>
            <RowList>
              {channels.items.map((item, index) => (
                <Row
                  key={`${index}-${item.label}`}
                  title={item.label}
                  line={item.description}
                  end={<ActionLink action={item.action} linkComponent={linkComponent} />}
                />
              ))}
            </RowList>
          </styled.div>
        ) : null}
        {hasHubs ? (
          <styled.div mt="7" lg={{ gridColumn: '1' }}>
            <styled.div mb="3">
              <SectionTitle size="lg">{hubs.title}</SectionTitle>
            </styled.div>
            <RowList>
              {hubs.items.map((hub, index) => (
                <Row
                  key={`${index}-${hub.city}`}
                  title={hub.city}
                  line={hub.hours}
                  end={hub.days}
                />
              ))}
            </RowList>
            {hubs.note ? <HubNote>{hubs.note}</HubNote> : null}
          </styled.div>
        ) : null}
      </styled.div>
    </MarketingSection>
  )
}
