import { styled } from '../../../styled-system/jsx'
import { LinkButton } from '../../components/link-button'
import {
  CtaBand,
  FeatureGrid,
  Hero,
  LogoCloud,
  MarketingSection,
  MediaCarousel,
  MediaSplit,
  SectionHeading,
  StatsBand,
  TeamGrid,
  Testimonial,
  Timeline,
} from '../../components/marketing'
import { CoverFigure } from '../../components/marketing/cover-figure'
import { SiteLayout } from '../../layouts/site-layout'
import { aboutLabels } from './content'
import type { AboutPageProps } from './types'

/**
 * The company About page inside the site layout: the hero, key numbers, logos, the story, values,
 * life, team, a testimonial, the timeline and a closing band. A section without data, and a button
 * without its href, are left out.
 */
export function AboutPage({
  chrome,
  content,
  careersHref,
  contactHref,
  storyId = 'story',
  labels,
}: AboutPageProps) {
  const text = { ...aboutLabels, ...labels }
  const { hero, stats, logos, story, values, life, team, testimonial, timeline, cta } = content
  const link = chrome.linkComponent
  const hasStats = (stats?.items.length ?? 0) > 0
  const hasStory = story !== undefined && story.paragraphs.length > 0
  return (
    <SiteLayout {...chrome} header="overlay">
      {/* The bottom padding is the section spacing again, between the last section and the footer. */}
      <styled.div pb={{ base: '12', md: '16' }}>
        <Hero
          eyebrow={hero.eyebrow}
          title={hero.title}
          lede={hero.lede}
          overlap={hasStats}
          actions={
            careersHref || hasStory ? (
              <>
                {careersHref ? (
                  <LinkButton href={careersHref} linkComponent={link} variant="solid" size="lg">
                    {text.openRoles}
                  </LinkButton>
                ) : null}
                {hasStory ? (
                  <LinkButton href={`#${storyId}`} variant="outline" size="lg">
                    {text.story}
                  </LinkButton>
                ) : null}
              </>
            ) : undefined
          }
        />
        {stats && hasStats ? <StatsBand label={stats.label} items={stats.items} overlap /> : null}
        {logos && logos.items.length > 0 ? (
          <LogoCloud label={logos.label} logos={logos.items} />
        ) : null}
        {story && hasStory ? (
          <MediaSplit
            id={storyId}
            eyebrow={story.eyebrow}
            title={story.title}
            media={
              <CoverFigure
                cover={story.cover}
                caption={story.caption}
                aspectRatio="16 / 9"
                w="full"
              />
            }
          >
            {story.paragraphs.map((paragraph, index) => (
              <styled.p key={index} m="0">
                {paragraph}
              </styled.p>
            ))}
          </MediaSplit>
        ) : null}
        {values && values.items.length > 0 ? (
          <MarketingSection>
            <SectionHeading eyebrow={values.eyebrow} title={values.title} />
            <FeatureGrid items={values.items} />
          </MarketingSection>
        ) : null}
        {life && life.slides.length > 0 ? (
          <MediaCarousel
            label={life.label}
            eyebrow={life.eyebrow}
            title={life.title}
            slides={life.slides}
          />
        ) : null}
        {team && team.people.length > 0 ? (
          <MarketingSection>
            <SectionHeading
              eyebrow={team.eyebrow}
              title={team.title}
              description={team.description}
            />
            <TeamGrid people={team.people} trim />
          </MarketingSection>
        ) : null}
        {testimonial ? (
          <MarketingSection>
            <Testimonial {...testimonial} />
          </MarketingSection>
        ) : null}
        {timeline && timeline.items.length > 0 ? (
          <MarketingSection>
            <SectionHeading eyebrow={timeline.eyebrow} title={timeline.title} />
            <Timeline items={timeline.items} />
          </MarketingSection>
        ) : null}
        {cta && (careersHref || contactHref) ? (
          <CtaBand
            title={cta.title}
            description={cta.description}
            actions={
              <>
                {contactHref ? (
                  <LinkButton href={contactHref} linkComponent={link} variant="outline" size="md">
                    {text.contact}
                  </LinkButton>
                ) : null}
                {careersHref ? (
                  <LinkButton href={careersHref} linkComponent={link} variant="solid" size="md">
                    {text.openRoles}
                  </LinkButton>
                ) : null}
              </>
            }
          />
        ) : null}
      </styled.div>
    </SiteLayout>
  )
}
