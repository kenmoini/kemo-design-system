# Contact Page Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the Contact page in two layouts (`side-by-side` and `self-service`) around one form with validation, a send that can fail and a confirmation, and make the site chrome's Contact links real.

**Architecture:** Two small shared pieces come first (`RadioCardField` in `components/forms`, `FaqAccordion` in `components/marketing`). `ContactForm` in `packages/ui/src/pages/contact` owns the fields, the zod schema, sending and the confirmation, with the topic control as a variant; `ContactPage` switches on `variant` and arranges the form with that layout's private parts inside `SiteLayout` (`header="sticky"`). The preview supplies mock content, a mock handler with the "fail" convention, two routes and the chrome changes.

**Tech Stack:** React 19, Next.js 16 App Router (standalone and static-export builds), Panda CSS 2.5, Ark UI 5.40 / Park UI components, react-hook-form with zod, `lucide-react`, Vitest + Testing Library (jsdom), Playwright.

**Spec:** `docs/superpowers/specs/2026-12-07-contact-page-design.md` (its "Decisions" and "Our calls" are binding). The look is `docs/superpowers/specs/assets/2026-12-07-contact-playback.html`. It builds on `docs/superpowers/specs/2026-12-04-example-families-roadmap.md` (the three "Changes made during the … build" sections override the earlier text; the last one holds the lessons), `docs/about-page.md`, `docs/shared-pieces.md` and `docs/park-ui.md` ("Composing the components").

## Global Constraints

- **Synced files are never hand-edited:** `packages/ui/src/components/ui/**` (except `password-input.tsx`), `src/theme/recipes/**`, `src/theme/colors/**`, `global-css.ts`, `conditions.ts`, `text-styles.ts`. No task here needs a port transform; if one seems needed, stop and report.
- No new npm dependencies in the library or the preview.
- Inside `packages/ui/src/**`: relative styled-system imports, Park components from `components/ui`, tokens only, static style props (a variant is a `cva` or a conditional between literal values; a style prop fed by a variable is not extracted), longhand spacing props (never a two-value string such as `gap="4 3"`), hide-only range rules for responsive show and hide, `'use client'` on every file with client-only hooks or event handlers. Shared modules (`components/**`, `layouts/**`, `lib/**`) never import `pages/**`.
- A component that forwards a recipe variant to a Park component passes literal values, or is tracked through `track()` in `packages/ui/panda.config.ts` with a row in `packages/ui/src/panda-manifest.test.ts`.
- Park's unstyled slots are composed `asChild`; style Park slot components with `css()` classes. A submit button uses Park's `loading` state (the one standing exception to "aria-disabled for a control that turns itself off"), and focus is sent somewhere deliberate when the send ends.
- Small text is at least 4.5:1 against its background: `fg.muted` for secondary text, never `fg.subtle` at `sm` or `xs`.
- New public names: value names into `PUBLIC` in `packages/ui/src/public-exports.test.ts`, type names into `packages/ui/src/public-types.test.ts`, in sorted position; never remove one.
- The preview imports the library only from the `@kemo/ui` root and its own modules through `@/`. It depends only on `@kemo/ui`, `lucide-react`, `next`, `next-themes` and React (so the mock handler and the demo cannot import `zod` or `react-hook-form`).
- Exactly one `h1` per page. A section whose content is absent is not rendered. Nothing is shown by colour alone. Library pages never fire toasts and never call a network. No `Math.random`, no wall clock.
- The house form pattern (`packages/ui/src/pages/access/forms/role-form.tsx`): `useForm` with `zodResolver`, `mode: 'onSubmit'`, `reValidateMode: 'onChange'`, `noValidate` on the form, fields from `components/forms`.
- The preview has two builds. Links go through `linkComponent`; a query parameter is read with `useSearchParams` inside `Suspense` (`apps/preview/src/components/forum/forum-demo.tsx`).
- **Test first.** Where a task has a "write the failing test" step, write it, run it and keep the failing output for the report before implementing. Reviewers judge each test by whether it would fail if its requirement broke.
- **Check chain before every commit:** `pnpm --filter @kemo/ui lib && pnpm test && pnpm typecheck && pnpm lint && pnpm format:check`.
- **E2E:** tasks that touch `apps/preview`, a layout or a page run `pnpm build && pnpm test:e2e` (built preview on :3100, sandbox disabled). The owner's dev server on :3000 is never stopped. E2E, gallery and `make pages-e2e` never run at the same time, and `make pages-e2e` leaves the export build in `.next` (run `pnpm build` before the next e2e or gallery run).
- With a modal open, everything behind it is out of the accessibility tree; Playwright treats an `aria-disabled` control as disabled. New e2e specs use `guardErrors`, `hydrated` and `open` from `apps/preview/e2e/helpers.ts`.
- **Visual baseline:** before Task 1 the controller captures the gallery of every existing family from the pre-phase commit and keeps it in the plan's workspace. "Unchanged" below means byte-identical to that baseline (three shots, `auth/login`, `auth/forgot-password` and `settings/profile`, can differ by about ten pixels between runs of one build: re-capture before reading a difference there as a change).
- Stage by explicit path only; one commit per task on `main`; no push. Starting counts: 1,227 library tests, 112 preview, 48 script, 341 e2e, 18 pages-e2e.

## Review Focus

1. **A second send while the first is pending** (a double click, or Enter in a field while the button waits): the host's `onSubmit` is called once. Pinned in Task 3.
2. **A send that settles after the form has gone** (the visitor navigates away mid-send): no state update on an unmounted component, no console error. Pinned in Task 3.
3. **Input the fields will really meet:** a name or message of only spaces is empty; an email with surrounding spaces is accepted trimmed; a pasted message over 2,000 characters is kept in the field and refused on Send with its count shown. Pinned in Tasks 3 and 6.
4. **The alert and a field in error under the pinned bar.** When focus moves to the alert or to the first field in error, it lands below the sticky bar, at 375 px too. Pinned in Task 6.
5. **`?topic=`** with an unknown value, and a host that passes one topic or none: the form still renders and sends. Pinned in Tasks 3 and 6.
6. **The static export:** `/contact/` redirects in the browser, the parameter is read, and Contact is marked current on a variant route. Pinned in Task 6.
7. **An existing page that looks different.** Only the About shots may change (the chrome gains Contact). Pinned by the baseline comparison in Task 7.

---

### Task 1: `RadioCardField`

**Files:**

- Create: `packages/ui/src/components/forms/radio-card-field.tsx`, `radio-card-field.test.tsx`
- Modify: `packages/ui/src/components/forms/index.ts`, `packages/ui/src/public-exports.test.ts`, `packages/ui/src/public-types.test.ts`, `docs/shared-pieces.md`

**Interfaces:**

- Produces `RadioCardOption = { value: string; label: string; description?: string }` and `RadioCardField({ label, options, value, onChange, helper?, error?, columns?, name? })` with `onChange: (value: string) => void` and `columns?: 1 | 2` (default `2`: two across from `md`, one below; `1` is one across at every width). Exports `RadioCardFieldProps`.
- Park's `RadioCardGroup` as a radio group named by `label`, each card showing the option's label and description with Park's indicator; `helper` under the group; `error` under the group in the error colour, tied to the group (`aria-describedby`, `aria-invalid`), with the same label, helper and error look as `RadioField` in `form-fields.tsx`.

- [ ] **Step 1: Write the failing tests**: a `radiogroup` named by the label with one `radio` per option; the card whose value matches is checked; clicking another calls `onChange` with its value once; arrow keys move the choice; `error` is rendered and is the group's description, and the group is invalid; `helper` renders; `columns={1}` and the default carry different column classes (assert the generated class once each).
- [ ] **Step 2: Run** `pnpm --filter @kemo/ui test -- radio-card-field` — Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** the check chain — Expected: PASS.
- [ ] **Step 5: Docs**: a row in `docs/shared-pieces.md` beside the other form fields.
- [ ] **Step 6: Commit** — `git commit -m "feat(ui): RadioCardField, a radio group drawn as cards"`.

### Task 2: `FaqAccordion`

**Files:**

- Create: `packages/ui/src/components/marketing/faq-accordion.tsx`, `faq-accordion.test.tsx`
- Modify: `packages/ui/src/components/marketing/index.ts`, `packages/ui/src/public-exports.test.ts`, `packages/ui/src/public-types.test.ts`, `docs/shared-pieces.md`

**Interfaces:**

- Produces `FaqItem = { question: string; answer: ReactNode }` and `FaqAccordion({ items, defaultOpen? })` with `defaultOpen?: number | null` (default `0`; `null` opens none; an index past the end opens none). Exports `FaqAccordionProps`.
- Park's `Accordion`: one item open at a time, the open one closable, each question a button that controls its answer's region, the synced chevron as its indicator. No heading of its own. Renders nothing for an empty list.

- [ ] **Step 1: Write the failing tests**: a button per question; the first answer shown by default and the others not; `defaultOpen={null}` shows none; opening the second closes the first; pressing the open question closes it; an empty list renders nothing; duplicate questions do not collide (keys).
- [ ] **Step 2: Run** `pnpm --filter @kemo/ui test -- faq-accordion` — Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** the check chain — Expected: PASS.
- [ ] **Step 5: Docs**: a row in the "Marketing sections" table of `docs/shared-pieces.md`.
- [ ] **Step 6: Commit** — `git commit -m "feat(ui): FaqAccordion, questions that open one at a time"`.

### Task 3: The contact schema and `ContactForm`

**Files:**

- Create: `packages/ui/src/pages/contact/{types.ts,content.ts,schemas.ts,schemas.test.ts,contact-form.tsx,contact-form.test.tsx,test-content.tsx,index.ts}`
- Modify: `packages/ui/src/index.ts`, `packages/ui/src/public-exports.test.ts`, `packages/ui/src/public-types.test.ts`

**Interfaces:**

- `ContactValues = { topic: string; name: string; email: string; company: string; message: string }`.
- `contactSchema` (zod) with `MESSAGE_MAX = 2000`: `name` trimmed, required ("Enter your name."); `email` trimmed, then `emailSchema` ("Enter a valid email address."); `company` trimmed, optional; `message` trimmed, required ("Write a message."), at most `MESSAGE_MAX` ("Keep the message under 2,000 characters."); `topic` a string. Parsed values are the trimmed ones.
- `ContactTopic = { id: string; label: string; description?: string; reply: string; note?: ReactNode }`.
- `ContactLabels` and its defaults `contactLabels` in `content.ts`: `topicCards` "What is it about?", `topicSelect` "Topic", `name` "Name", `email` "Work email", `emailPlaceholder` "you@company.com", `company` "Company (optional)", `message` "Message", `messagePlaceholder` "What should we know?", `send` "Send message", `sending` "Sending", `failed` "We could not send your message. Try again.", `sentTitle` "Message sent", `thanks: (firstName: string) => string` ("Thanks, Priya."), `writeTo: (email: string) => string` ("We will write to priya@northwind.example."), `summaryTopic` "Topic", `summaryMessage` "Message", `sendAnother` "Send another message", `count: (length: number, max: number) => string` ("1,843 of 2,000", through the library's `formatCount`).
- `ContactForm({ topics, topicControl, defaultTopic?, onSubmit, labels? })` with `topicControl: 'cards' | 'select'`, `onSubmit: (values: ContactValues) => void | Promise<void>`, `labels?: Partial<ContactLabels>`. Exports `ContactFormProps`.
- Behaviour, per the spec's "Behaviour" section: the chosen topic is `defaultTopic` when it names a topic, else the first; `'cards'` is `RadioCardField` (label `topicCards`), `'select'` is `SelectField` (label `topicSelect`); the topic's `note` shows under the control; the topic's `reply` shows beside the Send button; with no topics there is no control and no reply line and `topic` is sent as `''`. Name, email and message are `required`. The count shows under the message from 1,800 characters. Nothing validates before the first Send; then errors show, focus goes to the first field in error, and fields re-validate on change. While `onSubmit` is pending the button is `loading` with the `sending` label and a second submit does nothing. A rejection shows the error's message (or `failed`) in a `FormAlert` at the top of the form, keeps every value, and scrolls the alert into view and focuses it. A resolution replaces the form with the confirmation (`role="status"`, heading `sentTitle` as an `h2` that takes focus, the three sentences, a description list with the topic's label and the message, and the `sendAnother` button). `sendAnother` shows an empty form with the same topic and focus on Name.

- [ ] **Step 1: Write the failing schema tests**: each rule and its exact message; a name and a message of only spaces are empty; an email with surrounding spaces parses trimmed; exactly 2,000 characters passes and 2,001 fails; company may be empty.
- [ ] **Step 2: Write the failing form tests**: the default topic and `defaultTopic` (known and unknown id); the reply line and the note follow the topic in both controls; one topic, and no topics; no error before Send; an empty Send shows three messages with focus on Name; fixing a field clears its error without another Send; the count is absent at 1,799 characters and present at 1,800; a 2,001-character message stays in the field and is refused; `onSubmit` receives trimmed values once; while pending the button is disabled with "Sending" and a second submit (a click and Enter in a field) does not call `onSubmit` again; a rejection with a message shows it in an alert that has focus, and every field keeps its value; a rejection with no message shows `failed`; a resolution shows the confirmation with focus on its heading, the first word of the name, the reply sentence and the email; `sendAnother` returns an empty form with the topic kept and focus on Name; unmounting while pending and then settling logs no error; `labels` overrides one string and one function.
- [ ] **Step 3: Run** `pnpm --filter @kemo/ui test -- contact` — Expected: FAIL.
- [ ] **Step 4: Implement** the types, labels, schema and form.
- [ ] **Step 5: Run** the check chain — Expected: PASS.
- [ ] **Step 6: Commit** — `git commit -m "feat(ui): the contact form, its schema and its states"`.

### Task 4: `ContactPage` and its two layouts

**Files:**

- Create: `packages/ui/src/pages/contact/{contact-page.tsx,contact-page.test.tsx}` and private part files as needed (for example `side-by-side.tsx`, `self-service.tsx`, `parts.tsx`)
- Modify: `packages/ui/src/pages/contact/{types.ts,content.ts,index.ts,test-content.tsx}`, `packages/ui/src/public-exports.test.ts`, `packages/ui/src/public-types.test.ts`

**Interfaces:**

- `ContactVariant = 'side-by-side' | 'self-service'`; `contactVariants: Record<ContactVariant, { title: string; description: string }>` with titles "Side by side" and "Self-service first".
- `ContactContent`: `heading: { eyebrow?: string; title: string; lede?: string }`; `topics: ContactTopic[]`; `channels?: { title: string; items: { label: string; description?: string; action: { label: string; href: string } }[] }`; `hubs?: { title: string; items: { city: string; hours: string; days?: string }[]; note?: string }`; `shortcuts?: { icon?: ReactNode; title: string; description: string; action: { label: string; href: string } }[]`; `formHeading?: { title: string; description?: string }`; `faq?: { title: string; items: FaqItem[] }`.
- `ContactPage({ variant, chrome, content, onSubmit, defaultTopic?, labels? })` with `chrome: SiteChrome`. Renders `SiteLayout {...chrome} header="sticky"` and one `h1` (`content.heading.title`).
  - `side-by-side`: DOM order heading block, the form in a card (`topicControl="cards"`), the channels (`h2` `channels.title`, a list of rows), the hubs (`h2` `hubs.title`, a list of rows, then `hubs.note`); two columns from `lg` with the form on the end side spanning the rows, one column below. Ignores `shortcuts`, `formHeading`, `faq`.
  - `self-service`: heading block; the shortcut cards (a list, three across from `md`, one below with the icon beside the title); two columns from `lg`: `formHeading` (`h2` and line) over the form (`topicControl="select"`), and `faq` (`h2` and `FaqAccordion`); then the hubs as a strip with a visually hidden `h2` (`hubs.title`) and `hubs.note`. Ignores `channels`.
- An action link whose href starts with `mailto:`, `tel:` or `http` is a plain anchor; any other goes through `chrome.linkComponent`.

- [ ] **Step 1: Write the failing tests** with a full `test-content.tsx`: each variant has one `h1` and its `h2`s in order; A renders channels and hubs and no shortcut, form heading or FAQ; C renders shortcuts, the form heading, the FAQ and the hubs' hidden heading and no channel list; A's topic is a radio group and C's a combobox; each optional key omitted in turn removes that section and its heading only; a `mailto:` action is a plain anchor and a site path uses the link component; the header is `data-header="sticky"` even when the chrome sets another; `onSubmit`, `defaultTopic` and `labels` reach the form.
- [ ] **Step 2: Run** `pnpm --filter @kemo/ui test -- contact-page` — Expected: FAIL.
- [ ] **Step 3: Implement**, reading order, proportions and spacing from the playback and the spec's "The look" (text styles are given there).
- [ ] **Step 4: Run** the check chain — Expected: PASS.
- [ ] **Step 5: Commit** — `git commit -m "feat(ui): the Contact page in two layouts"`.

### Task 5: The preview routes, the mock handler and the chrome

**Files:**

- Create: `apps/preview/src/lib/mock-contact.tsx`, `apps/preview/src/lib/mock-contact.test.ts`, `apps/preview/src/components/contact/contact-demo.tsx`, `apps/preview/src/app/contact/page.tsx`, `apps/preview/src/app/contact/[variant]/page.tsx`
- Modify: `apps/preview/src/lib/site-chrome.tsx`, `apps/preview/src/lib/panel-sections.ts`, `apps/preview/e2e/about.spec.ts` and any other spec that lists the site chrome's links, `docs/known-issues.md` (M1), `docs/about-page.md` (the nav and footer lists and the sentence about the unbuilt routes)

**Interfaces:**

- `contactContent: ContactContent` in `mock-contact.tsx`: the playback's desktop copy word for word, the four topics with the spec's "Copy" table (reply sentences and notes), the five questions with the spec's answers, three hubs, the postal line, four channels, three shortcuts ("Ask the community" to `/forum`, "Read the FAQ" to `/faq`, "Report a vulnerability" to `mailto:security@kemo.example`) with `lucide-react` icons.
- `mockContactSubmit(values: { name: string; message: string }): Promise<void>`: resolves after 600 ms; rejects with `new Error('We could not send your message. Nothing was lost: try again, or write to sales@kemo.example.')` when the name or the message contains "fail" (any case).
- `/contact` redirects to `/contact/side-by-side`. `/contact/[variant]`: `generateStaticParams` from `contactVariants`, `notFound()` for an unknown id, `metadata.title` "Contact · <variant title>", rendering the client `ContactDemo({ variant })`, which reads `?topic=` (`useSearchParams` in `Suspense`, the form keyed on it) and renders `ContactPage` with `useSiteChrome()`.
- `site-chrome.tsx`: the nav gains Contact (`/contact`) after Community; the footer's Support group becomes Contact, FAQ, Community; a nav item is current when the path equals its href or starts with its href followed by `/`; `/contact` leaves the `unbuilt` set (`/careers` stays).
- The panel gains "Contact: side by side" and "Contact: self-service first" under "Pages", after "About".

- [ ] **Step 1: Write the failing handler test** (`mock-contact.test.ts`, with fake timers): a normal send resolves after 600 ms and not before; "fail" in the name, and "FAIL" in the message, reject with the sentence above.
- [ ] **Step 2: Run** `pnpm --filter @kemo/preview test` — Expected: FAIL.
- [ ] **Step 3: Implement** the files above and update the specs that list the chrome's links (the About phone-menu and footer tests now expect Contact; "Contact us" still points at `/contact`).
- [ ] **Step 4: Compare with the playback.** `pnpm build`, then capture both routes at 1440, 800 and 375 in both themes, plus in layout A at 1440 and 375: the errors state, the sending state, the failed state (type "fail" in the message) and the sent state. Compare each with the playback frame by frame; fix what differs (in the library component when the difference is there, with its tests updated) and list anything left unmatched with the reason.
- [ ] **Step 5: Run** the check chain, `pnpm build && pnpm test:e2e`, then `make pages-e2e` — Expected: PASS (341 and 18; no new e2e yet).
- [ ] **Step 6: Docs**: reword M1 to Careers only; correct `docs/about-page.md`.
- [ ] **Step 7: Commit** — `git commit -m "feat(preview): the Contact routes, the mock handler and Contact in the site chrome"` (library look fixes, if any, as a separate commit before it).

### Task 6: End-to-end tests

**Files:**

- Create: `apps/preview/e2e/contact.spec.ts`
- Modify: `apps/preview/e2e-pages/pages.spec.ts`, `apps/preview/e2e/about.spec.ts` (one test)

- [ ] **Step 1: Write `contact.spec.ts`**, running the flow tests for both variants from one table:
  - each route answers 200 with one `h1` and no console error; `/contact` lands on `/contact/side-by-side`; `/contact/nope` is a 404; no horizontal scroll at 375 and 768;
  - an empty Send shows "Enter your name.", "Enter a valid email address." and "Write a message.", with focus on Name and Name below the pinned bar;
  - fixing each field clears its error;
  - a send with "fail" in the message shows the button's sending state, then the alert with the handler's sentence, focused and wholly inside the viewport below the bar, at 1440 and at 375, with every field still holding its text;
  - a good send shows "Message sent" focused, "Thanks, Priya.", the topic's reply sentence and the email; "Send another message" returns an empty form with the same topic and focus on Name;
  - a double click on Send sends once (the confirmation appears once and no error is logged);
  - choosing Security changes the line beside the button and shows the note; `?topic=security` preselects it; `?topic=nope` leaves Sales;
  - a 2,001-character paste shows the count and is refused on Send with the limit message, and the text is still there;
  - C: the first question is open, opening the second closes it; the three shortcut links have their hrefs;
  - A: the four channel links have their hrefs;
  - the bar is pinned after scrolling; the dark theme (a card's background differs from the light theme's).
- [ ] **Step 2:** in `about.spec.ts`, "Contact us" now navigates to the Contact page (the `h1` is visible). In `pages.spec.ts`: `${BASE}/contact/` ends at `${BASE}/contact/side-by-side/`; `${BASE}/contact/self-service/?topic=security` has Security chosen; the Site nav marks Contact current there.
- [ ] **Step 3: Run** `pnpm build`, the new spec alone with `--repeat-each=5`, then `pnpm test:e2e`, then `make pages-e2e` — Expected: PASS. A test that fails because the page is wrong is fixed in the page, not in the test; list each such fix.
- [ ] **Step 4: Commit** — `git commit -m "test(preview): the Contact page end to end, on both builds"`.

### Task 7: Gallery, docs and final verification

**Files:**

- Modify: `apps/preview/gallery/manifest.ts`, `docs/gallery/README.md` (generated), `docs/shared-pieces.md`, `docs/development.md`, `README.md`, `docs/superpowers/specs/2026-12-04-example-families-roadmap.md` (the Order table's and the brief table's Contact rows)
- Create: `docs/contact-page.md`, PNGs under `docs/gallery/contact/`; changed PNGs under `docs/gallery/about/`

- [ ] **Step 1: Gallery.** Family `contact` after `about`, guide `../contact-page.md`: `side-by-side` and `self-service` (both themes); `side-by-side-phone` and `self-service-phone` (`viewport` 375 by 812, light); `errors` (A, light, `fullPage: false`, `setup` presses Send); `sent` (A, light, `fullPage: false`, `setup` fills the form, sends and waits for "Message sent"). Capture with `make gallery ONLY=contact`, open every PNG (crop the tall ones) and compare with the playback.
- [ ] **Step 2: Baseline comparison.** `make gallery`, then compare every re-captured PNG outside `docs/gallery/contact/` with the controller's baseline. Byte-identical files are restored with `git checkout --`. The About shots are expected to differ (the nav and footer gain Contact): look at each, confirm nothing else changed, and commit them. Any other difference is reported with the file and the reason, and not committed.
- [ ] **Step 3: Write `docs/contact-page.md`** in the shape of `docs/about-page.md`: the exports, the two variants, `ContactContent` and `ContactTopic`, the form's behaviour state by state, `labels`, what a host's `onSubmit` must do, the preview routes and the "fail" convention, limits, a "Screenshots:" line. Read the source for every statement; do not write from this plan.
- [ ] **Step 4: Update** `docs/shared-pieces.md` (confirm the rows from Tasks 1 and 2), `docs/development.md` (what `contact.spec.ts` and the Pages checks cover), `README.md` (the page sets, the guides table, roadmap item 9's "done so far") and the roadmap's two Contact rows (two layouts at `/contact/[variant]`).
- [ ] **Step 5: Final verification**: the check chain; `pnpm build && pnpm test:e2e`; `make pages-e2e`; `node scripts/park-ui/sync.mjs port` leaves the tree unchanged; `git status --short` is empty after the commit.
- [ ] **Step 6: Commit** — `git commit -m "docs: the Contact page guide and screenshots; About's shots with Contact in the chrome"`.
