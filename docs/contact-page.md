# Contact page

A company Contact page, presentational like the other families: what the page says comes in as data
(`ContactContent`), and the host supplies the site chrome (`SiteChrome`, which carries
`linkComponent`) and `onSubmit`, which receives the form's values. It sits outside the console shell
in `SiteLayout` with the sticky header: the plain solid bar, pinned to the top. There are two
layouts, `side-by-side` and `self-service`, around one form (`ContactForm`), which is also exported
for a page of your own. The library sends nothing: the form validates, hands the values to
`onSubmit`, and shows a failure or a confirmation from what `onSubmit` does.

Screenshots: [gallery](gallery/README.md#contact-page).

Exports from `@kenmoini/ui`: `ContactPage`, `ContactForm`, `contactVariants`, `contactLabels`,
`contactSchema` and `CONTACT_MESSAGE_MAX` (2000), and the types `ContactPageProps`,
`ContactFormProps`, `ContactContent`, `ContactTopic`, `ContactAction`, `ContactVariant`,
`ContactLabels` and `ContactValues`. The page brought two shared pieces, `RadioCardField` (forms)
and `FaqAccordion` (marketing), with their prop and item types; see
[Shared pieces](shared-pieces.md).

## The page

```tsx
<ContactPage
  variant="side-by-side" // or "self-service"
  chrome={chrome} // SiteChrome, spread onto SiteLayout
  content={content} // ContactContent
  onSubmit={send} // (values: ContactValues) => void | Promise<void>
  defaultTopic="security" // a topic's id; read when the form mounts
  labels={{ send: 'Send' }} // any of contactLabels, each on its own
/>
```

| Prop           | Type                     | Meaning                                                                                                                                    |
| -------------- | ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------ |
| `variant`      | `ContactVariant`         | `side-by-side` or `self-service`, the layouts below                                                                                        |
| `chrome`       | `SiteChrome`             | The site's top bar and footer. The page spreads it onto `SiteLayout` and sets `header="sticky"` after it (see [About page](about-page.md)) |
| `content`      | `ContactContent`         | Everything the page says (below); each layout draws the keys it uses and ignores the others                                                |
| `onSubmit`     | function                 | Receives the form's values; resolve to show the confirmation, reject to show the failure (see "What `onSubmit` must do")                   |
| `defaultTopic` | `string`, optional       | The topic chosen at first, when it is the `id` of one of `content.topics`; otherwise the first topic. Read when the form mounts, not after |
| `labels`       | `Partial<ContactLabels>` | Overrides the form's words in `contactLabels` (below), each on its own. The page's other text comes from `content`                         |

`contactVariants` names the two layouts for a host's routes and menus, each with a `title` and a
`description`: `side-by-side` is "Side by side" and `self-service` is "Self-service first".

### The two layouts

**Side by side** (`side-by-side`): the form in a card beside the ways to reach the team. One
`MarketingSection`, a single column below `lg` and two from `lg`: the start column (`1fr`) holds the
heading, the channels and the hubs as a compact stack, and the end column (`1.15fr`) holds the form
card, spanning their rows. The DOM order is the heading, the form card, the channels and the hubs,
so a phone shows them in that order and the tab order reaches the form before the channels' links
at every width.

| #   | Section  | `content` key | What it renders                                                                                                                   | Rendered when            |
| --- | -------- | ------------- | --------------------------------------------------------------------------------------------------------------------------------- | ------------------------ |
| 1   | Heading  | `heading`     | The eyebrow, the `h1` and the lede                                                                                                | Always                   |
| 2   | Form     | `topics`      | `ContactForm` with the topic as radio cards, in a bordered card on the `gray.surface.bg` surface                                  | Always                   |
| 3   | Channels | `channels`    | `channels.title` as an `h2`, then a row per item: the label and the description at the start, the action's link at the end        | `channels.items` has one |
| 4   | Hubs     | `hubs`        | `hubs.title` as an `h2`, then a row per hub: the city and the hours at the start, the days at the end; `hubs.note` under the list | `hubs.items` has one     |

The rows are separated by hairlines. The topic cards are two across from `md` and one across below
it.

**Self-service first** (`self-service`): the shortcuts first, then the form beside the questions.
Its `MarketingSection`s are the heading (at most 40rem wide) and the shortcut cards; the form beside
the FAQ (two columns from `lg`, the form's `1.2fr` and the FAQ's `1fr`; one column below `lg`, the
FAQ under the form); and, when there are hubs, the hubs as a strip.

| #   | Section      | `content` key | What it renders                                                                                                                                                                                                                        | Rendered when          |
| --- | ------------ | ------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------- |
| 1   | Heading      | `heading`     | The eyebrow, the `h1` and the lede                                                                                                                                                                                                     | Always                 |
| 2   | Shortcuts    | `shortcuts`   | A list of cards, each an icon tile, a bold title (not a heading), a line and the action's link. Three across from `md`, the icon above the title and the link at the card's foot; one column below `md`, the icon beside the title     | `shortcuts` has one    |
| 3   | Form heading | `formHeading` | `formHeading.title` as an `h2` and its `description` under it, over the form                                                                                                                                                           | `formHeading` is given |
| 4   | Form         | `topics`      | `ContactForm` with the topic as a select, on the page (no card)                                                                                                                                                                        | Always                 |
| 5   | FAQ          | `faq`         | `faq.title` as an `h2` and a `FaqAccordion` of `faq.items`, the first question open                                                                                                                                                    | `faq.items` has one    |
| 6   | Hubs         | `hubs`        | A visually hidden `h2` (`hubs.title`), then a strip of hubs, each under a rule: the city, and the hours and days on one line ("09:00 to 18:00 WET, Mon to Fri"). Three across from `md`, one column below. `hubs.note` under the strip | `hubs.items` has one   |

Both layouts draw the same heading block: the eyebrow (small uppercase, muted), the `h1` at `3xl`
(`4xl` from `md`) and the lede in muted body text. Section titles are `h2`s at `lg` in Side by side
and `xl` in Self-service first.

### The content

The content model (`packages/ui/src/pages/contact/types.ts`); `heading` and `topics` are required:

```ts
interface ContactContent {
  heading: { eyebrow?: string; title: string; lede?: string } // title is the page's one h1
  topics: ContactTopic[] // empty: no topic control
  channels?: {
    // side-by-side only
    title: string
    items: { label: string; description?: string; action: ContactAction }[]
  }
  hubs?: {
    // both layouts
    title: string // a visible h2 in side-by-side, a visually hidden one in self-service
    items: { city: string; hours: string; days?: string }[]
    note?: string // a line under the list
  }
  shortcuts?: {
    // self-service only
    icon?: ReactNode // in a tile, hidden from assistive technology
    title: string
    description: string
    action: ContactAction
  }[]
  formHeading?: { title: string; description?: string } // self-service only
  faq?: { title: string; items: FaqItem[] } // self-service only; FaqItem is { question, answer }
}
interface ContactTopic {
  id: string // the value sent as `topic`
  label: string
  description?: string // under the label on its radio card; the select shows the label only
  reply: string // a whole sentence with its full stop: beside Send and in the confirmation
  note?: ReactNode // under the topic control while this topic is chosen
}
interface ContactAction {
  label: string // the link's text
  href: string
}
```

An action's link is a text link, underlined. A `mailto:`, `tel:`, `http:` or `https:` href is a
plain anchor; any other href (a site path, a hash) goes through the chrome's `linkComponent`.

What is left out when content is absent:

- A section whose key is absent, or whose list is empty, is not rendered, heading included. A hubs
  `note` goes with its section.
- The heading and the form always render. With no topics there is no topic control, no line beside
  Send and no topic in the confirmation.
- A layout ignores the keys it does not draw: `shortcuts`, `formHeading` and `faq` in Side by side,
  `channels` in Self-service first.

## The form

`ContactForm` holds a topic, Name, Work email, Company (optional) and Message, with the house
pattern: `react-hook-form` with `contactSchema` through the zod resolver, `noValidate` on the form.
Name and Work email sit side by side from `md` and stack below it. The required fields show the
house asterisk; Company says "(optional)" in its label. The message box is four rows. Send is a
solid button at size `lg`; beside it, at the start of the row from `md` and above a full-width
button below it, is the chosen topic's `reply` sentence, which is also Send's accessible
description.

On the page the `<form>` is a named `form` landmark: Side by side names it with `labels.form`
("Contact form"), and Self-service first by the form heading's title (`aria-labelledby`), or with
`labels.form` when there is no `formHeading`. The confirmation that replaces the form is not a
landmark.

The topic control:

- **Radio cards** (`topicControl="cards"`, Side by side): a `RadioCardField` labelled "What is it
  about?". Each radio's accessible name is its topic's `label`, and the topic's `description` is
  tied to it with `aria-describedby`. The chosen topic's `note` shows under the cards and is the
  group's description. When the visitor picks another topic, its note's text is also put in a
  visually hidden polite live region, since a screen reader arrowing between radios does not read
  the group's description again. That happens only on the visitor's change: not on load, and not
  when the host swaps the topics.
- **A select** (`topicControl="select"`, Self-service first): a select labelled "Topic" listing the
  topics' labels. The note shows under it and is the trigger's description.

One topic is always chosen. Only the starting choice is fixed when the form mounts: `defaultTopic`
when it names one of `topics`, otherwise the first; `defaultTopic` is not read again. `topics` is
read on every render: if the host later passes a list without the chosen topic, the first is shown
and sent until the visitor picks another, and if a later list holds the chosen topic again, it is
shown again.

The rules, fixed in `contactSchema` (every text is trimmed first, so a field of spaces is empty):

| Field      | Rule                                                        | Message                                                         |
| ---------- | ----------------------------------------------------------- | --------------------------------------------------------------- |
| Name       | Not empty                                                   | "Enter your name."                                              |
| Work email | A valid address (`emailSchema`), surrounding spaces gone    | "Enter a valid email address."                                  |
| Company    | None                                                        |                                                                 |
| Message    | Not empty, at most `CONTACT_MESSAGE_MAX` (2,000) characters | "Write a message." / "Keep the message under 2,000 characters." |

The states, in order:

| State                  | What the visitor sees                                                                                                                                                                                                    | Focus                      |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------- |
| Ready                  | The chosen topic and its reply sentence, the fields empty. Nothing is validated before the first Send                                                                                                                    | Where the visitor puts it  |
| Errors                 | After a Send with a field in error: each field in error has a red border and its message under it (the field is `aria-invalid` and described by the message). From then on each field re-validates as it changes         | The first field in error   |
| Sending                | Send shows a spinner and "Sending" and is disabled (Park's `loading`) while `onSubmit` is pending; the fields keep what was typed. Another submit (a second click, Enter in a field) does nothing until the send settles | Not moved by the form      |
| Failed                 | `onSubmit` rejected: an alert at the top of the form shows the message (below), scrolled into view; everything typed is still there and Send is ready again                                                              | The alert                  |
| Sent                   | `onSubmit` resolved: the form is replaced by the confirmation                                                                                                                                                            | The confirmation's heading |
| "Send another message" | An empty form with the same topic chosen and no errors                                                                                                                                                                   | Name                       |

- **The count.** From 1,800 characters (counted trimmed, as the limit is) a count shows under the
  message, "1,843 of 2,000". It is the field's helper text, so it is read with the field rather than
  announced on every keystroke. Typing past the limit is not blocked: the count reads "2,001 of
  2,000" and Send shows the limit's error, keeping the text.
- **The failure alert** is the shared `FormFailure` (`components/forms`): Park's `Alert`
  (`status="error"`, `variant="surface"`) with its own alert icon. The form sends through the
  shared `useFormSend`, which holds the failure and the guard against a second submit. The alert
  is a `role="group"` named by its message, not a `role="alert"`: it takes focus (it is focusable
  from script only, with no ring), and focus is the announcement, so the message is read once. On
  mount it is scrolled into view (`block: 'nearest'`) and then focused, because on a phone the top
  of the form is off screen when Send is pressed; it keeps clear of the pinned bar. Each rejection
  draws a new alert, so a repeated message is focused and read again. The alert stays until the
  next Send that passes validation.
- **The confirmation** is the shared `FormConfirmation`: a tick, the `h2` "Message sent"
  (focusable from script, focused on mount, which announces it), then three lines in a
  `role="status"` region: "Thanks, Priya." (the first word of the name), the topic's `reply`, and
  "We will write to priya@northwind.example."; then a summary list (Topic, the topic's label;
  Message, the message as sent, line breaks kept) and an outline "Send another message" button.
  The status region holds the three lines only, not the heading, the summary or the button.

### `labels`

`contactLabels` holds the form's words; `labels` overrides any of them. Where a value is inserted the
label is a function. The validation messages belong to `contactSchema` and cannot be changed here.

| Key                  | Default                                              | Where                                           |
| -------------------- | ---------------------------------------------------- | ----------------------------------------------- |
| `form`               | "Contact form"                                       | The form's name; only `ContactPage` reads it    |
| `topicCards`         | "What is it about?"                                  | The topic's label as radio cards                |
| `topicSelect`        | "Topic"                                              | The topic's label as a select                   |
| `name`               | "Name"                                               | Field label                                     |
| `email`              | "Work email"                                         | Field label                                     |
| `emailPlaceholder`   | "you@company.com"                                    | Placeholder                                     |
| `company`            | "Company (optional)"                                 | Field label                                     |
| `message`            | "Message"                                            | Field label                                     |
| `messagePlaceholder` | "What should we know?"                               | Placeholder                                     |
| `send`               | "Send message"                                       | The button                                      |
| `sending`            | "Sending"                                            | The button while `onSubmit` is pending          |
| `failed`             | "We could not send your message. Try again."         | The alert when the rejection carries no message |
| `sentTitle`          | "Message sent"                                       | The confirmation's heading                      |
| `thanks`             | ``(firstName) => `Thanks, ${firstName}.` ``          | The confirmation's first line                   |
| `writeTo`            | ``(email) => `We will write to ${email}.` ``         | The confirmation's last line                    |
| `summaryTopic`       | "Topic"                                              | The summary's first row                         |
| `summaryMessage`     | "Message"                                            | The summary's second row                        |
| `sendAnother`        | "Send another message"                               | The confirmation's button                       |
| `count`              | `(length, max) => "1,843 of 2,000"` (en-GB grouping) | Under the message from 1,800 characters         |

### What `onSubmit` must do

- **It receives `ContactValues`**, `{ topic, name, email, company, message }`, as strings. `name`,
  `email`, `company` and `message` are trimmed, and `company` is `''` when left empty. `topic` is the
  chosen topic's `id`, or `''` when there are no topics.
- **It is called only with valid values,** and never twice at once from one form: while a submit
  runs, the button is disabled and another submit of the form does nothing.
- **To confirm, return or resolve.** A plain return counts as success.
- **To fail, throw or reject.** An `Error`'s message, or a non-empty string, is the whole alert, so
  write it for the visitor (the preview's says what to do next). A rejection without a message
  shows `labels.failed`. The form keeps everything typed and does not retry: the visitor presses
  Send again.
- **It must settle.** The form has no timeout: until `onSubmit` settles, Send stays in its loading
  state.
- **It comes from a client component.** `ContactForm` is a client component (`contact-form.tsx`
  starts with `'use client'`); `ContactPage` and its two layouts are not marked, and hand
  `onSubmit` to the form as it is. Next requires the props passed to a client component to be
  serializable, and a function is not, unless it is a Server Function. So the component that writes
  `onSubmit` must itself be inside a client boundary: render `ContactPage` from a `'use client'`
  file, as the preview's `ContactDemo` does (`apps/preview/src/components/contact/contact-demo.tsx`).
- **A Server Function passed straight in** crosses that boundary, but an error it throws reaches the
  browser, in a production build, with its message replaced by React's generic one ("An error
  occurred in the Server Components render. The specific message is omitted in production
  builds..."), and the form would show that as the alert. Next's guide models expected errors as
  return values (`apps/preview/node_modules/next/dist/docs/01-app/01-getting-started/10-error-handling.md`):
  return a result from the Server Function, and throw the visitor's sentence from a client wrapper.

  ```tsx
  'use client'
  // sendContact is a Server Function that returns { ok: boolean } and never throws on purpose.
  async function send(values: ContactValues) {
    const { ok } = await sendContact(values)
    if (!ok) throw new Error('We could not send your message. Try again in a minute.')
  }
  ```

- **`fetch` resolves on an error status.** A 500 resolves like a 200, so without a check the form
  shows "Message sent" for a message that was not sent: check `response.ok` and throw. A network
  failure rejects with the browser's own `TypeError` (Chrome's message is "Failed to fetch"), which
  the form would show as the alert: catch it and throw a sentence of your own.

  ```tsx
  async function send(values: ContactValues) {
    let response: Response
    try {
      response = await fetch('/api/contact', { method: 'POST', body: JSON.stringify(values) })
    } catch {
      throw new Error('We could not reach our server. Check your connection and try again.')
    }
    if (!response.ok) throw new Error('We could not send your message. Try again in a minute.')
  }
  ```

- **A send that settles after the form has gone** (the visitor left the page) changes nothing on
  screen.
- **Delivery is the host's:** the library never calls a network or fires a toast. Spam protection,
  rate limits and attachments are not part of the form.

### The form on its own

`ContactForm` takes `topics`, `topicControl` (`'cards'` or `'select'`), `defaultTopic`, `onSubmit`
and `labels`, with the meanings above, and `aria-label` or `aria-labelledby`, which it puts on the
`<form>`; a named form is a `form` landmark, and without either the form has no name. It draws no
card or heading of its own: Side by side puts it in a card, Self-service first under `formHeading`.
It is a client component (`'use client'`).

## Limits

- `defaultTopic` is read when the form mounts, so a later change does not move the choice; give the
  page a new `key` to start again with another topic (the preview does, for `?topic=`).
- A host with a server should read the topic from the page's `searchParams` on the server and pass
  it as `defaultTopic`. The preview's `Suspense` arrangement (below) exists for the static export,
  which has no server: its fallback shows the first topic until the browser has read the URL.
- The confirmation's heading is an `h2`: `FormConfirmation` takes a `headingLevel`, but `ContactForm`
  does not pass one. `FaqAccordion`'s questions are fixed `h3`s and take no level.
- With the radio cards, a screen-reader user reading line by line after picking a topic meets its
  note twice: under the cards, then in the visually hidden live region after them.
- In Self-service first without a FAQ, the form keeps its `1.2fr` column from `lg` and the FAQ's
  column stays empty.
- The validation messages are fixed in `contactSchema`; `labels` does not reach them.
- Focus and the scrolled alert land below the pinned bar through the theme's scroll padding, which
  is applied through `html:has(...)`: a browser without `:has()` can leave them under the bar (M15
  in [Known issues](known-issues.md)).
- A `SiteLayout` rendered from a server component needs a `linkComponent` that can cross into a
  client component, such as Next's `Link` (M13).

Not included: layouts other than these two, sending anything (no captcha, honeypot, rate limit or
attachment), a status page, live chat, a map, live clocks or opening-hours logic for the hubs,
different fields per topic, and localisation.

## In the preview

`/contact` (`apps/preview/src/app/contact/page.tsx`) redirects to `/contact/side-by-side`.
`/contact/[variant]` (`apps/preview/src/app/contact/[variant]/page.tsx`) prerenders both layouts
from `contactVariants` (`generateStaticParams`), titles them "Contact · Side by side" and "Contact ·
Self-service first" (inside the preview's title template), and answers 404 for any other id. Each
renders `ContactDemo` (`apps/preview/src/components/contact/contact-demo.tsx`, `'use client'`):
`ContactPage` with the preview's site chrome, `contactContentFor(variant)`, `mockContactSubmit` and
the topic from `?topic=`. The preview panel lists the two as "Contact: side by side" and "Contact: self-service
first" under "Pages".

- **`?topic=`** is read with `useSearchParams` inside `Suspense`, so it works in the static export:
  the prerendered page is the fallback, with the first topic chosen, and in the browser the page is
  drawn again with the URL's topic. It is keyed on the topic, so the form mounts afresh with it
  (the form reads its topic on mount). An unknown topic leaves the first chosen:
  `/contact/self-service?topic=security` opens on Security, `?topic=nope` on Sales.
- **The content** is in `apps/preview/src/lib/mock-contact.tsx`: the approved playback's copy, with
  the lines the playback only describes (the reply sentences, the notes, the answers) from the spec.
  `contactContent` holds everything, with Side by side's heading; `contactHeadings` has a heading
  per layout ("Talk to the people who build Kemo" and "The quickest way to an answer"); and
  `contactContentFor(variant)` joins the two. Copy the join, not the bare `contactContent`, or
  Self-service first shows Side by side's heading. The copy: four topics (Sales; Support, with a
  note; Security, with a note holding the security address as an underlined `mailto:` link, so it
  is not told apart by colour alone; Something else), four channels (three addresses and "Open the
  forum" to `/forum`), three hubs (Lisbon, Lagos and Osaka) with the postal line, three shortcuts
  with `lucide-react` icons (to `/forum`, `/faq` and the security address), the form heading and
  five questions.
- **The "fail" convention.** `mockContactSubmit` waits `contactDelayMs` (600 ms), then resolves.
  When the name or the message contains "fail", in any case, it rejects after the same wait with
  "We could not send your message. Nothing was lost: try again, or write to sales@kemo.example.",
  which the alert shows.
- **The chrome** is `useSiteChrome()` in `apps/preview/src/lib/site-chrome.tsx`, shared with the
  About page (see [About page](about-page.md)): the nav About, Blog, Community, Contact (to
  `/contact`) and Careers, and the footer's Support group Contact, FAQ and Community. A nav item is
  current when the path is its href or starts with its href and a `/`, so Contact is marked on both
  layouts. The phone menu's "See open roles" leads to the Careers openings page (`/careers`), whose
  closing band's "Write to us" opens this page at `/contact/side-by-side?topic=other`.
- **The tests** are `apps/preview/e2e/contact.spec.ts` and the Pages smoke suite's Contact checks;
  see [Development](development.md).
