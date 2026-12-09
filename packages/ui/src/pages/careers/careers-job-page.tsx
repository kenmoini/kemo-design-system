'use client'
import { type MouseEvent, useEffect, useRef } from 'react'
import { css } from '../../../styled-system/css'
import { styled } from '../../../styled-system/jsx'
import { Crumbs } from '../../components/crumbs'
import { MarketingSection } from '../../components/marketing'
import { Eyebrow } from '../../components/marketing/eyebrow'
import { Prose } from '../../components/prose'
import { Card, Heading } from '../../components/ui'
import { SiteLayout } from '../../layouts/site-layout'
import { CareersApplyForm } from './careers-apply-form'
import { careersLabels } from './content'
import { applyFocusTarget, JobSummary, JobTags } from './parts'
import type { CareersJobPageProps } from './types'

/** The apply card's id: the summary card's button is a link to it. */
const APPLY_ID = 'apply'

// From `lg` the summary card sits in the narrow second column, level with the text, and stays in
// view below the pinned bar: the bar is `sizes.14` high (the theme's scroll padding says the same),
// and the card keeps a gap under it. Below `lg` it is the first row, as the DOM has it.
const summaryPlace = css({
  lg: {
    gridColumn: '2',
    gridRow: '1',
    position: 'sticky',
    top: 'calc({sizes.14} + {spacing.6})',
  },
})

/**
 * A role's page inside the site layout, under the pinned bar: crumbs back to the openings page, the
 * team as the eyebrow, the title and its tags; then the role's text with the apply card under it,
 * and a summary card (a button down to the apply card, the facts, the "Questions?" line). From
 * `lg` the summary card is a narrow column beside the text that stays in view; below `lg` it comes
 * first. What the host leaves out (the pay band, the posted date, the address, the text) is not
 * drawn.
 */
export function CareersJobPage({
  chrome,
  job,
  team,
  careersHref,
  careersLabel = 'Careers',
  contact,
  apply,
  onSubmit,
  labels,
  applyLabels,
}: CareersJobPageProps) {
  const text = { ...careersLabels, ...labels }
  const link = chrome.linkComponent
  const applyRef = useRef<HTMLDivElement>(null)

  const tags = [job.location, job.type, job.pay].filter((tag): tag is string => Boolean(tag))
  const facts = [
    { label: text.factTeam, value: team.label },
    { label: text.factLocation, value: job.location },
    { label: text.factType, value: job.type },
    ...(job.pay ? [{ label: text.factPay, value: job.pay }] : []),
    ...(job.posted ? [{ label: text.factPosted, value: job.posted }] : []),
  ]

  // The summary's button is a real link to the card, so the browser scrolls it into view below the
  // bar (the theme's scroll padding), with or without script. Its jump runs after this handler and,
  // the card not being focusable, clears focus (Chrome does), so focus moves on the next frame: by
  // then the target is on screen and focusing it scrolls nothing. A frame still waiting is
  // cancelled by the next press, which asks for its own, and when the page goes.
  const frame = useRef<number | undefined>(undefined)
  const cancelFrame = () => {
    if (frame.current !== undefined) cancelAnimationFrame(frame.current)
    frame.current = undefined
  }
  useEffect(() => cancelFrame, [])
  const focusApply = (event: MouseEvent<HTMLElement>) => {
    // A modified click opens the link elsewhere; this page stays as it is.
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
    cancelFrame()
    frame.current = requestAnimationFrame(() => {
      frame.current = undefined
      const card = applyRef.current
      if (card) applyFocusTarget(card)?.focus()
    })
  }

  return (
    <SiteLayout {...chrome} header="sticky">
      {/* The bottom padding is the section spacing again, between the last section and the footer. */}
      <styled.div pb={{ base: '12', md: '16' }}>
        <MarketingSection mt={{ base: '6', md: '8' }}>
          <Crumbs
            items={[{ label: careersLabel, href: careersHref }, { label: job.title }]}
            linkComponent={link}
          />
          <styled.div mt={{ base: '5', md: '6' }}>
            <Eyebrow>{team.label}</Eyebrow>
            <Heading
              as="h1"
              textStyle={{ base: '3xl', md: '4xl' }}
              fontWeight="semibold"
              letterSpacing="tight"
              mt="1"
            >
              {job.title}
            </Heading>
            <JobTags tags={tags} />
          </styled.div>
          {/* The summary card is first in the DOM, so a phone and the tab order reach it before the
              text; from `lg` the grid places it in the second column. */}
          <styled.div
            display="grid"
            gridTemplateColumns={{ base: 'minmax(0, 1fr)', lg: 'minmax(0, 1fr) 16rem' }}
            columnGap="10"
            rowGap="7"
            alignItems="start"
            mt={{ base: '7', md: '8' }}
          >
            <JobSummary
              label={text.summary}
              action={text.applyAction}
              actionHref={`#${APPLY_ID}`}
              onAction={focusApply}
              facts={facts}
              contact={contact}
              questions={text.questions}
              linkComponent={link}
              className={summaryPlace}
            />
            <styled.div
              minW="0"
              display="flex"
              flexDirection="column"
              gap="8"
              lg={{ gridColumn: '1', gridRow: '1' }}
            >
              {job.body.length > 0 ? <Prose blocks={job.body} /> : null}
              {/* The global scroll padding lands the hash below the bar; the margin adds the gap
                  the summary card keeps there, so the two cards' tops line up. */}
              <Card.Root
                ref={applyRef}
                id={APPLY_ID}
                variant="outline"
                p={{ base: '5', md: '6' }}
                scrollMarginTop="6"
              >
                <CareersApplyForm
                  title={apply.title}
                  description={apply.description}
                  reply={apply.reply}
                  privacy={apply.privacy}
                  role={job.title}
                  rolesHref={careersHref}
                  linkComponent={link}
                  onSubmit={onSubmit}
                  labels={applyLabels}
                />
              </Card.Root>
            </styled.div>
          </styled.div>
        </MarketingSection>
      </styled.div>
    </SiteLayout>
  )
}
