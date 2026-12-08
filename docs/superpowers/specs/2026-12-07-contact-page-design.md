# Contact page: two layouts, one form

Date: 2026-12-07. Status: both mockup screens approved in the visual brainstorm. Everything under "Our
calls" was decided by the author of this document, not by the owner.

Builds on: `docs/superpowers/specs/2026-12-04-example-families-roadmap.md` (Phase 2, and its three "Changes
made during the … build" sections, which override the earlier text), `docs/about-page.md`,
`docs/shared-pieces.md` and `docs/park-ui.md` ("Composing the components").

Mockups (fragments for the brainstorm frame; they render standalone in a browser):

- `docs/superpowers/specs/assets/2026-12-07-contact-layouts.html` (four layouts; A, "Side by side", and C,
  "Self-service first", chosen)
- `docs/superpowers/specs/assets/2026-12-07-contact-playback.html` (approved as shown; **this is the
  reference for the look** of both layouts at desktop and phone width, the form's four states, and the dark
  theme)

## Intent

The company site has an About page whose "Contact us" button leads nowhere. This phase builds the page it
points at, in two layouts that share one form, and with it the first public form in the design system: a
topic choice, validation, a send that can fail, and a confirmation. Careers' apply form and Pricing's "talk
to sales" come next and reuse the pieces.

| Part       | What it is                                                                                      |
| ---------- | ----------------------------------------------------------------------------------------------- |
| The form   | `ContactForm`: topic, name, work email, company, message; errors, sending, failure, sent        |
| Two pages  | `ContactPage` with `variant`: `side-by-side` (A) and `self-service` (C)                         |
| New shared | `RadioCardField` (forms), `FaqAccordion` (marketing), an `action` slot on `FeatureGrid`'s cards |
| Preview    | `/contact/[variant]`, the chrome's Contact links made real, e2e on both builds, gallery, guide  |

## Goals, non-goals, anti-goals

**Goals**

- Both layouts as the playback draws them, at 1440, 768 and 375 px, in the light and dark host themes.
- One form with one behaviour in both layouts; only the topic control differs (radio cards in A, a select in
  C).
- Every state can be seen without a network: field errors, sending, a failed send that keeps what was
  typed, and the confirmation.
- Keyboard and screen-reader use works throughout: errors are tied to their fields and announced, focus goes
  where the visitor needs it after each step, the topic cards are a labelled radio group.
- The About page's "Contact us" and the site chrome's Contact links lead to a real page.

**Non-goals**

- Layouts B and D from the first mockup screen.
- Sending anything: the host's `onSubmit` receives the values. No captcha, honeypot, rate limit or
  attachment.
- A status page, live chat, a map, live clocks for the hubs, or opening-hours logic.
- Different fields per topic (layout B's idea). The topic changes two lines of text, nothing else.
- Localisation.

**Anti-goals** (the phase has failed if any of these is true, even with every test green)

- A failed send loses what the visitor typed.
- The visitor cannot tell whether the message was sent.
- An error is shown by colour alone, or is not reachable from its field by assistive technology.
- The form behaves differently in the two layouts beyond the topic control.

## Constraints

- The roadmap's rules and the lessons of Phases 0.1, 0.2 and 1 bind (see the roadmap's last section):
  no hand edits to synced files; tokens only; static style props and literal recipe variants; longhand
  spacing props; hide-only range rules; shared modules never import `pages/**`; the root barrel names its
  `lib/` exports; the two public-surface guard tests are extended, never trimmed; Park's unstyled slots are
  composed `asChild`; a control that turns itself off while focused uses `aria-disabled`; small text is at
  least 4.5:1 against its background (the owner's standing preference, whatever grey a mockup draws).
- No new npm dependencies. The library already has `react-hook-form`, `zod` and `@hookform/resolvers`; the
  preview depends only on `@kemo/ui`, `lucide-react`, `next`, `next-themes` and React.
- Library pages never fire toasts and never call a network. The page reports through the host's callback
  and confirms inline.
- The preview has two builds (standalone and the static GitHub Pages export under a base path with trailing
  slashes). Both routes and the `?topic=` parameter must work in both.
- One commit per task on `main`; e2e, gallery and `make pages-e2e` never run at the same time; the owner's
  dev server on 3000 is left alone.
- "No visual change" for every existing page at 1440 px, the About page included, is proved against a
  same-day baseline capture of the commit before the phase.

**What exists today** (read before planning)

- `packages/ui/src/components/forms/form-fields.tsx`: `TextField`, `TextareaField`, `SelectField`,
  `RadioField` and others (label, `error`, `helper`, `required`), `FormError`, `useFormSubmit` (runs the
  host's `onSubmit` and turns a rejection into an error message) and `useRefocusAfter`. `FormAlert` is in
  `form-alert.tsx`. The Access forms (`pages/access/forms/*.tsx`) show the house pattern: `react-hook-form`
  with a zod resolver, `mode: 'onSubmit'`, `reValidateMode: 'onChange'`, `noValidate` on the form.
- `packages/ui/src/lib/email-schema.ts`: `emailSchema` ("Enter a valid email address.").
- Park's `RadioCardGroup` and `Accordion` are synced and shown on the reference pages; neither has a
  form-field or content wrapper yet.
- The site chrome and marketing sections from Phase 1: `SiteLayout` (`header="sticky"` has no user yet),
  `SiteChrome`, `MarketingSection`, `SectionHeading`, `Hero` (a `plain` tone), `FeatureGrid`.
- The preview's `apps/preview/src/lib/site-chrome.tsx` lists only pages that exist, and wraps Next's `Link`
  so the two unbuilt routes (`/careers`, `/contact`) are not prefetched (known issue M1).
- The blog shows how a family with variations is routed: `/blog` redirects to the first variation,
  `/blog/[variant]` has `generateStaticParams` and a 404 for an unknown id, and `blogVariants` in the
  library names them. The forum demo shows how a query parameter is read in both builds (`useSearchParams`
  inside `Suspense`).

## Approaches

The owner chose the two layouts from mockups. What was left is how the form and the two pages are cut.

1. **One form component, two page arrangements (chosen).** `ContactForm` owns the fields, validation,
   sending and the confirmation, and takes the topic control as a variant. `ContactPage` switches on
   `variant` and arranges the form with that layout's other parts. The form is exported, so a host can put
   it on a page of its own.
2. **Two independent pages** sharing a schema. The approved playback says the form's states are "the same
   in both layouts"; two implementations would drift.
3. **A generic form builder** driven by a field list. Careers' apply form has a file upload and different
   fields; a builder would be designed against one example and re-cut for the second.

## The look

The playback mockup is the reference. It is drawn at about 0.6 scale: read order, alignment and
proportions from it and use the nearest theme text style. Sections sit in the marketing container (72rem at
most, the header's gutters). The top bar is the plain solid bar, pinned (`header="sticky"`), with the
chrome's dark columned footer.

**A, `side-by-side`.** Two columns from `lg`. Left: the eyebrow "Contact", the `h1`, a lede, then "Or reach
us directly" (four rows: a label and a line on the left, a link on the right) and "Where we are" (three
rows: city and hours on the left, days on the right) with the postal line under it. Right: a card holding
the form, with the topic as radio cards two across at its top. Below `lg` it is one column in this order:
heading and lede, the form card, the channels, the hubs; the topic cards go one across below `md`.

**C, `self-service`.** The eyebrow, `h1` and lede at the start edge; three shortcut cards across (icon,
title, a line, a link at the foot); then two columns: "Still need us? Write to the team" with the form
(the topic as a select) and, beside it, "Before you write" with an accordion of questions, the first open;
then the three hubs as a strip (a rule over each city) with the postal line. Below `md` everything is one
column in that order, the shortcut cards with the icon beside the title.

**The form's states** (the playback's second row):

1. **Errors.** A field in error has a red border and a line under it saying what is missing.
2. **Sending.** The button shows a spinner and "Sending"; the fields keep what was typed.
3. **Failed.** A red alert at the top of the form says so; everything typed is still there.
4. **Sent.** The form is replaced by a confirmation: a tick, "Message sent", one sentence, a short summary
   (topic, message) and a "Send another message" button.

Text sizes, as nearest styles: the `h1` `3xl` rising to `4xl` at `md`; section headings (`h2`) `lg` in A's
left column and `xl` in C; body `md`; row lines, hints and errors `sm`; the eyebrow as Phase 1's. No text
below 4.5:1.

## Behaviour

- **Topic.** The host passes the topics (the demo has four: Sales, Support, Security, Something else), each
  with a label, a short description, a reply sentence and optionally a note. One is always chosen: the
  `defaultTopic` if it names a topic, otherwise the first. A is a radio card group labelled "What is it
  about?"; C is a select labelled "Topic". The sentence beside the Send button is the chosen topic's reply
  sentence ("Sales replies within one working day."). A topic's note, when it has one, shows under the
  topic control (Support: where customers get help faster; Security: do not put vulnerability details in
  this form, with the security address).
- **Fields.** Name (required), work email (required, `emailSchema`), company (optional), message (required,
  at most 2,000 characters). Leading and trailing spaces do not count. From 1,800 characters a count shows
  under the message ("1,843 of 2,000"); over the limit is an error on Send, not a block on typing.
- **Errors.** Nothing is validated until Send is pressed. Then every field in error shows its message
  ("Enter your name.", "Enter a valid email address.", "Write a message.", "Keep the message under 2,000
  characters."), focus moves to the first one, and from then on each field re-validates as it changes.
- **Sending.** Send calls the host's `onSubmit(values)`. While it is pending the button is in its loading
  state and a second press does nothing. If it rejects, an alert at the top of the form shows the error's
  message (or a default sentence when it has none), nothing typed is lost, and focus stays usable (the
  button takes it back, as `useRefocusAfter` does elsewhere).
- **Sent.** When `onSubmit` resolves, the form is replaced by the confirmation and focus moves to its
  heading. The sentence uses the first word of the name, the topic's reply sentence and the email
  ("Thanks, Priya. Sales replies within one working day, to priya@northwind.example."). "Send another
  message" brings back an empty form with the same topic chosen and focus on the first field.
- **Links.** A channel's or shortcut's link is whatever href the host gives: `mailto:` and absolute URLs
  are plain anchors; site paths go through the chrome's `linkComponent`.
- **Accordion.** One question open at a time; the first is open on load; every question can be closed.
- **Empty content.** A section whose list is absent or empty is not rendered, heading included. The form
  always renders; with no topics there is no topic control and no reply sentence.
- **`?topic=` (preview).** `/contact/<variant>?topic=security` opens with that topic chosen; an unknown
  value is ignored.

## Components and API

Names are fixed; a prop not listed is the builder's to add if a part needs it. All are exported from the
`@kemo/ui` root with their prop types.

**`components/forms` (new)**

`RadioCardField({ label, options, value, onChange, error?, helper?, columns? })` with
`options: { value: string; label: string; description?: string }[]` and `columns?: 1 | 2` (default 2 from
`md`, 1 below). Park's `RadioCardGroup` as a labelled radio group, with the same label, helper and error
treatment as `RadioField`.

**`components/marketing`**

- `FaqAccordion({ items, defaultOpen? })` with `items: { question: string; answer: ReactNode }[]` (new). Park's
  `Accordion`, one open at a time, collapsible; `defaultOpen` is an index (default 0, `null` for none). It
  renders no heading of its own. Written for Pricing's FAQ too.
- `FeatureGrid`'s items gain `action?: ReactNode`, rendered at the foot of the card. Cards without one are
  unchanged.

**`pages/contact` (new)**

- `contactVariants`: `'side-by-side'` ("Side by side") and `'self-service'` ("Self-service first"), each
  with a title and a description, as `blogVariants` has. Type `ContactVariant`.
- `contactSchema` (zod) and `ContactValues`: `{ topic: string; name: string; email: string; company: string;
message: string }`.
- `ContactForm({ topics, topicControl, defaultTopic?, onSubmit, labels? })` with
  `topicControl: 'cards' | 'select'`, `ContactTopic = { id: string; label: string; description?: string;
reply: string; note?: ReactNode }`, and `onSubmit: (values: ContactValues) => void | Promise<void>`
  (resolve to confirm, reject to show the error's message).
- `ContactPage({ variant, chrome, content, onSubmit, defaultTopic?, labels? })` with `chrome: SiteChrome`
  and `content: ContactContent`:
  - `heading: { eyebrow?: string; title: string; lede?: string }` (required; `title` is the `h1`),
  - `topics: ContactTopic[]`,
  - `channels?: { title: string; items: { label: string; description?: string; action: { label: string;
href: string } }[] }` (A),
  - `hubs?: { title: string; items: { city: string; hours: string; days?: string }[]; note?: string }`
    (both),
  - `shortcuts?: { icon?: ReactNode; title: string; description: string; action: { label: string; href:
string } }[]` (C),
  - `formHeading?: { title: string; description?: string }` (C's "Still need us? Write to the team"),
  - `faq?: { title: string; items: FaqAccordion's items }` (C).
    A variant ignores the keys it does not draw. The page sets `header="sticky"` itself.
- Fixed strings (field labels, button labels, error messages, the confirmation's words, the default failure
  sentence) are defaults in `content.ts`, overridable through `labels`, as the other families do.

## Preview

- `/contact` redirects to `/contact/side-by-side`; `/contact/[variant]` renders `ContactPage` for a known
  variant and 404s otherwise, with `generateStaticParams` and a title per variant, as the blog's routes do.
- Mock content in `apps/preview/src/lib/mock-contact.tsx`: the playback's copy, word for word. The mock
  handler waits 600 ms and follows the "fail" convention: a name or message containing "fail" rejects with
  "We could not send your message. Nothing was lost: try again, or write to sales@kemo.example."
- `?topic=` is read with `useSearchParams` inside `Suspense`, so it works in the static export.
- The site chrome gains Contact: the nav (About, Blog, Community, Contact) and the footer's Support group
  (Contact, FAQ, Community). `/contact` leaves the list of unbuilt routes; `/careers` stays on it, and known
  issue M1 is reworded to Careers only.
- The preview panel gains two entries; gallery family `contact` (guide `docs/contact-page.md`): each layout
  at 1440 in both themes and at 375; the errors state and the sent state (A, light).
- Guide `docs/contact-page.md` in the shape of `docs/about-page.md`; `docs/shared-pieces.md` gains
  `RadioCardField`, `FaqAccordion` and `FeatureGrid`'s `action`; README rows; the roadmap's Order row.

## Tests

- **Unit (library).** `RadioCardField`: a labelled radio group, the chosen card, `onChange`, the error tied
  to the group. `FaqAccordion`: buttons and regions, the first open, one at a time, all closable, an empty
  list renders nothing. `FeatureGrid`: a card with and without `action`. `contactSchema`: each rule and its
  message, trimming, the 2,000 limit. `ContactForm`: default topic and `defaultTopic`; the reply sentence
  and the note follow the topic; nothing validates before Send; each error and focus on the first; an error
  clears when its field is fixed; the pending state and a second press; a rejection shows the message and
  keeps every value; a resolution shows the confirmation with focus on its heading; "Send another message";
  both topic controls drive the same value. `ContactPage`: one `h1` in each variant; each variant renders
  its own sections in order and ignores the other's keys; omitted sections; the header mode.
- **Static extraction.** A manifest row for any new wrapper that forwards a recipe variant.
- **Public surface.** The new value and type names in the two guard tests.
- **E2E (`apps/preview/e2e/contact.spec.ts`).** Both routes answer 200 with one `h1` and no console errors;
  `/contact` redirects; an unknown variant is a 404; no horizontal scroll at 375 and 768; the whole flow in
  each layout (errors on an empty Send with focus on Name; fix them; a "fail" send shows the alert and keeps
  the text; a good send shows the confirmation with focus on its heading; "Send another message" returns an
  empty form with the same topic); the topic changes the reply sentence and shows the Security note;
  `?topic=security` preselects it in both layouts; the accordion opens one at a time; the count appears at
  1,800 characters and an over-long message is refused; the bar stays pinned and a focused field is never
  under it; the dark theme; About's "Contact us" now reaches the page.
- **Pages export.** `/contact/` redirects in the browser, `/contact/self-service/?topic=security` preselects
  the topic, and the Site nav marks Contact current.
- **Visual.** A same-day baseline of every existing family at 1440: byte-identical, except the About shots
  whose top bar and footer gain the Contact links (looked at and re-committed).

## Decisions (owner)

1. **Two layouts: A, Side by side, and C, Self-service first** (2026-12-07, first mockup screen).
2. **The playback is approved as shown,** including hubs in place of offices, the four form states, the
   company field in both layouts, the FAQ card in place of a status-page card, and the form before the
   channels on phones in A.

## Our calls

1. Variation ids are `side-by-side` and `self-service`; `/contact` redirects to the first.
2. The topic changes two lines of text (the reply sentence and an optional note) and nothing else: no
   per-topic fields, no per-topic address in the failure message.
3. One topic is always chosen (the first by default), so the form has no "choose a topic" error.
4. Validation waits for the first Send, then re-validates on change: the house pattern in the Access forms.
5. The failure message is the rejected error's message; the library supplies a default only when there is
   none. The demo's sentence is the mock handler's.
6. The confirmation greets by the first word of the name and repeats the email, so a typo is visible.
7. `ContactForm` is exported, like the blog's `SubscribeForm`. `RadioCardField` and `FaqAccordion` are
   shared from the start, because Pricing and Careers are their next users.
8. C's shortcut cards are `FeatureGrid` with a new `action` slot, not a new component.
9. The bar is `header="sticky"`: the playback says it stays at the top while scrolling, and no hero here is
   dark. This is the mode's first use.
10. In A the DOM order is heading, form, channels, hubs, placed in two columns from `lg` by the grid, so
    phones get the approved order and the tab order reaches the form before the links at every width.
11. Hubs are fixed text; no clocks, so no screenshot or test depends on the time.
12. The message's count appears only near the limit (from 1,800), so the form stays quiet for most people.
13. The mock handler's delay is 600 ms, long enough to see the sending state and short enough for e2e.
14. Contact joins the preview's nav and footer in this phase and `/contact` stops being an unbuilt route.
    The About gallery shots change for that reason only.
15. The guide is `docs/contact-page.md` (singular, as About's), though the family has two layouts.

## Left to the builder

- The file split inside `pages/contact`, and whether A's channel rows and the hub list are small private
  components or inline.
- Whether C's heading block is `Hero tone="plain" align="start"` or the page's own markup, as long as there
  is one `h1` and the look matches.
- How the confirmation takes focus and how "Send another message" resets the form.
- Icon choices for C's three shortcuts and the confirmation's tick, from `lucide-react`.
- The exact spacing, the card's padding and the alert's wording beyond what the playback shows.
- How the character count is announced to assistive technology without reading out on every keystroke.
