import type { Locator, Page } from '@playwright/test'
import { componentGroups } from '../src/lib/component-groups'

/**
 * The screenshot gallery under docs/gallery: one entry per preview page, grouped by the page family
 * (one family per guide under docs/). `pnpm gallery` captures every entry and rewrites
 * docs/gallery/README.md from this list; see docs/development.md, "Screenshot gallery".
 *
 * Add an entry for every new page, and for a component whose look is worth a picture; a `setup`
 * step can open a dialog or press a toggle first.
 */

export type GalleryTheme = 'light' | 'dark'

export interface GalleryShot {
  /** File name under docs/gallery/<family>/, without the extension. */
  id: string
  title: string
  route: string
  /**
   * Text of the page's h1 to wait for before the shot. Set it on routes whose unknown ids render
   * a client-side 404 (also an h1), so a wrong route fails the capture instead of saving a 404.
   */
  heading?: string
  /**
   * Host themes to capture: `<id>.png` for light, `<id>.dark.png` for dark. Default: both. Set
   * `['light']` on a page that forces dark mode (auth, status), where the two would be identical.
   */
  themes?: GalleryTheme[]
  /** Steps to run after the page has hydrated and before the shot (open a dialog, press a toggle). */
  setup?: (page: Page) => Promise<void>
  /** Shown under the thumbnail. */
  note?: string
  /**
   * The viewport the page is loaded and captured at. Default: the config's 1440 by 900. The index
   * marks a shot narrower than `md` (768) as a phone shot.
   */
  viewport?: { width: number; height: number }
  /**
   * `false` captures the viewport only (the first screen, or where `setup` scrolled to) instead of
   * the whole page. Default: `true`. The index marks such a shot.
   */
  fullPage?: boolean
}

export interface GalleryFamily {
  /** Folder name under docs/gallery/, and the section id in its README. */
  id: string
  title: string
  description: string
  /** The guide for this family, relative to docs/gallery/. */
  guide: string
  shots: GalleryShot[]
}

export const DEFAULT_THEMES: GalleryTheme[] = ['light', 'dark']

/** The themes a shot is captured in. */
export function themesOf(shot: GalleryShot): GalleryTheme[] {
  return shot.themes ?? DEFAULT_THEMES
}

/** For pages that force dark mode: one capture, the host theme makes no difference. */
const forcedDark: GalleryTheme[] = ['light']

const DEPLOYMENT = '/deployments/prod-us-east/checkout/checkout-api'
const POST = 'cold-start-62'
const THREAD = 'schema-browser-crd'
const THREAD_TITLE = 'Schema browser shows no CRD fields after 4.2'

/** The phone the About and Contact shots are taken on. */
const PHONE = { width: 375, height: 812 }

/** The Contact page's form, inside the page's `main`. */
const contactForm = (page: Page) => page.getByRole('main').locator('form')

/** The Careers role the job page's shots are taken on. */
const ROLE = '/careers/senior-platform-engineer'

/** A CV as the apply form's picker hands it over: a PDF of 184 kB. */
const CV_PDF = {
  name: 'priya-raman-cv.pdf',
  mimeType: 'application/pdf',
  buffer: Buffer.alloc(184_000, 0x25),
}

/**
 * Scrolls until the element's top sits `gap` px below the pinned bar's lower edge, as the About
 * family's scrolled shot does.
 */
const scrollBelowBar = (target: Locator, gap: number) =>
  target.evaluate((el, below) => {
    const bar = document.querySelector('header[data-header]')!.getBoundingClientRect()
    window.scrollTo(0, window.scrollY + el.getBoundingClientRect().top - bar.bottom - below)
  }, gap)

/** The openings page's "Open roles" section, just below the bar. */
const showRoles = (page: Page) => scrollBelowBar(page.locator('#open-roles'), 32)

/**
 * A role's apply card, just below the bar where its summary button lands it, with the summary
 * card pinned beside it.
 */
const showApplyCard = (page: Page) => scrollBelowBar(page.locator('#apply'), 24)

/** The apply form, inside the role's apply card. */
const applyForm = (page: Page) => page.locator('#apply form')

/** Gives the apply form a file through its hidden input, as a pick does. */
const pickCv = (page: Page, file: typeof CV_PDF) =>
  applyForm(page).locator('input[type=file]').setInputFiles(file)

/** What a component page's shot needs beyond its registry entry, by group id. */
const componentShotExtras: Record<string, Pick<GalleryShot, 'note' | 'setup'>> = {
  pickers: {
    note: 'Zag measures the slider thumbs after load, so the capture waits for one.',
    setup: async (page) => {
      await page
        .locator('[data-scope="slider"][data-part="thumb"]')
        .first()
        .waitFor({ state: 'visible' })
    },
  },
}

export const families: GalleryFamily[] = [
  {
    id: 'auth',
    title: 'Auth pages',
    description:
      'Sign in, Register, Forgot Password and Complete Profile on the Nightfall gradient. The drawer stays dark whatever the host theme, so each page is captured once.',
    guide: '../auth-pages.md',
    shots: [
      { id: 'login', title: 'Sign in', route: '/login', themes: forcedDark },
      { id: 'register', title: 'Create your account', route: '/register', themes: forcedDark },
      {
        id: 'forgot-password',
        title: 'Reset your password',
        route: '/forgot-password',
        themes: forcedDark,
      },
      {
        id: 'complete-profile',
        title: 'Complete your profile',
        route: '/complete-profile',
        themes: forcedDark,
      },
    ],
  },
  {
    id: 'dashboard',
    title: 'Dashboard',
    description:
      'The application shell (top bar, side navigation, page header and footer) around the overview dashboard and its widget family.',
    guide: '../dashboard.md',
    shots: [{ id: 'dashboard', title: 'Overview dashboard', route: '/dashboard' }],
  },
  {
    id: 'status',
    title: 'Status pages and console pages',
    description:
      'The bare status pages (401, 403, 404, 500, 503 and Maintenance, forced dark on the muted gradient, so captured once) and the console pages rendered inside the shell (FAQ and the Blank page), then the full-height and standalone-site starters.',
    guide: '../status-pages.md',
    shots: [
      { id: '401', title: '401 Unauthorized', route: '/errors/401', themes: forcedDark },
      { id: '403', title: '403 Forbidden', route: '/errors/403', themes: forcedDark },
      { id: '404', title: '404 Not found', route: '/errors/404', themes: forcedDark },
      { id: '500', title: '500 Server error', route: '/errors/500', themes: forcedDark },
      { id: '503', title: '503 Unavailable', route: '/errors/503', themes: forcedDark },
      { id: 'maintenance', title: 'Maintenance', route: '/maintenance', themes: forcedDark },
      { id: 'faq', title: 'FAQ', route: '/faq' },
      { id: 'blank', title: 'Blank page', route: '/blank' },
      { id: 'blank-fill', title: 'Blank page: full height', route: '/blank/fill' },
      { id: 'site-blank', title: 'Standalone blank page', route: '/blank/site' },
      {
        id: 'site-blank-fill',
        title: 'Standalone blank page: full height',
        route: '/blank/site-fill',
      },
    ],
  },
  {
    id: 'access',
    title: 'Access page',
    description:
      'The ten-tab Access page: Overview, the six object tables on DataTable (users, groups, roles, permissions, service accounts, OAuth apps), Audit, OIDC and Settings.',
    guide: '../access-page.md',
    shots: [
      { id: 'overview', title: 'Overview', route: '/access' },
      { id: 'users', title: 'Users', route: '/access/users' },
      { id: 'groups', title: 'Groups', route: '/access/groups' },
      { id: 'roles', title: 'Roles', route: '/access/roles' },
      { id: 'permissions', title: 'Permissions', route: '/access/permissions' },
      { id: 'audit', title: 'Audit', route: '/access/audit' },
      { id: 'oidc', title: 'OIDC', route: '/access/oidc' },
      { id: 'service-accounts', title: 'Service accounts', route: '/access/service-accounts' },
      { id: 'oauth-apps', title: 'OAuth apps', route: '/access/oauth-apps' },
      { id: 'settings', title: 'Settings', route: '/access/settings' },
    ],
  },
  {
    id: 'settings',
    title: 'Settings demo',
    description:
      'The preview-only Settings demo: five tabs built from the Park components, with a toast in frame on the Profile tab.',
    guide: '../settings-demo.md',
    shots: [
      {
        id: 'profile',
        title: 'Profile',
        route: '/settings',
        note: 'After saving a changed display name, so the "Profile saved" toast is in frame.',
        setup: async (page) => {
          const card = page
            .locator('.card__root')
            .filter({ has: page.getByRole('heading', { level: 2, name: 'Profile', exact: true }) })
          await card.getByLabel('Edit display name').click()
          const input = card.getByRole('textbox', { name: 'Display name' })
          await input.waitFor({ state: 'visible' })
          await input.fill('Ken Moini-Lee')
          await input.press('Enter')
          await input.waitFor({ state: 'hidden' })
          await card.getByRole('button', { name: 'Save profile' }).click()
          await page.getByRole('status', { name: 'Profile saved', exact: true }).waitFor()
        },
      },
      { id: 'appearance', title: 'Appearance', route: '/settings/appearance' },
      { id: 'security', title: 'Security', route: '/settings/security' },
      { id: 'notifications', title: 'Notifications', route: '/settings/notifications' },
      { id: 'data', title: 'Data', route: '/settings/data' },
    ],
  },
  {
    id: 'about',
    title: 'About page',
    description:
      'The company About page in the site chrome: the clear top bar over the Nightfall hero, the marketing sections, the closing band and the dark columned footer; then the solid bar after scrolling, the page on a phone and the phone menu.',
    guide: '../about-page.md',
    shots: [
      { id: 'about', title: 'About', route: '/about' },
      {
        id: 'about-scrolled',
        title: 'About: scrolled',
        route: '/about',
        fullPage: false,
        note: 'Scrolled to "What we hold to": the bar is solid, in the host theme.',
        setup: async (page) => {
          const heading = page.getByRole('heading', { level: 2, name: 'What we hold to' })
          // Just below the bar, so the heading shows. The bar is solid once the hero's end (below
          // its buttons) is above the bar's lower edge, long before this.
          await heading.evaluate((el) => {
            const bar = document.querySelector('header[data-header]')!.getBoundingClientRect()
            window.scrollTo(0, window.scrollY + el.getBoundingClientRect().top - bar.bottom - 32)
          })
          await page.locator('header[data-header][data-measured]:not([data-clear])').waitFor()
        },
      },
      { id: 'about-phone', title: 'About: phone', route: '/about', viewport: PHONE },
      {
        id: 'about-phone-menu',
        title: 'About: phone menu',
        route: '/about',
        viewport: PHONE,
        fullPage: false,
        themes: ['light'],
        note: 'With the menu open.',
        setup: async (page) => {
          await page.getByRole('button', { name: 'Open menu' }).click()
          await page.getByRole('dialog', { name: 'Menu' }).waitFor()
        },
      },
    ],
  },
  {
    id: 'contact',
    title: 'Contact page',
    description:
      'The Contact page in its two layouts, in the site chrome with the pinned bar: Side by side (the form in a card beside the direct channels and the hubs) and Self-service first (shortcut cards, then the form beside a FAQ, and the hubs as a strip); each on a phone; then the form after an empty Send and its confirmation.',
    guide: '../contact-page.md',
    shots: [
      { id: 'side-by-side', title: 'Side by side', route: '/contact/side-by-side' },
      { id: 'self-service', title: 'Self-service first', route: '/contact/self-service' },
      {
        id: 'side-by-side-phone',
        title: 'Side by side: phone',
        route: '/contact/side-by-side',
        viewport: PHONE,
        themes: ['light'],
      },
      {
        id: 'self-service-phone',
        title: 'Self-service first: phone',
        route: '/contact/self-service',
        viewport: PHONE,
        themes: ['light'],
      },
      {
        id: 'errors',
        title: 'Side by side: errors',
        route: '/contact/side-by-side',
        fullPage: false,
        themes: ['light'],
        note: 'After Send on the empty form: each required field says what is missing, and Name has focus.',
        setup: async (page) => {
          const form = contactForm(page)
          await form.getByRole('button', { name: 'Send message' }).click()
          await form.getByText('Write a message.', { exact: true }).waitFor()
        },
      },
      {
        id: 'sent',
        title: 'Side by side: sent',
        route: '/contact/side-by-side',
        fullPage: false,
        themes: ['light'],
        note: 'After a send: the confirmation replaces the form, its heading focused.',
        setup: async (page) => {
          const form = contactForm(page)
          const field = (name: string) => form.getByRole('textbox', { name, exact: true })
          await field('Name').fill('Priya Raman')
          await field('Work email').fill('priya@northwind.example')
          await field('Company (optional)').fill('Northwind')
          await field('Message').fill('We run forty services and want to move them next quarter.')
          await form.getByRole('button', { name: 'Send message' }).click()
          // The mock handler answers after 600 ms.
          await page.getByRole('heading', { level: 2, name: 'Message sent' }).waitFor()
        },
      },
    ],
  },
  {
    id: 'careers',
    title: 'Careers pages',
    description:
      'The openings page under the overlay bar (the Nightfall hero, the stats band, how we work, the open roles under a search box and two selects, grouped by team, and the closing band) and a role’s page under the pinned bar (the role’s text, the summary card beside it and the apply card under it); each on a phone; then a filtered list, the empty result, and the apply form after an empty Send, with a CV chosen, with a file refused and once sent.',
    guide: '../careers-pages.md',
    shots: [
      { id: 'openings', title: 'Open roles', route: '/careers' },
      { id: 'job', title: 'A role', route: ROLE },
      {
        id: 'openings-phone',
        title: 'Open roles: phone',
        route: '/careers',
        viewport: PHONE,
        themes: ['light'],
      },
      {
        id: 'job-phone',
        title: 'A role: phone',
        route: ROLE,
        viewport: PHONE,
        themes: ['light'],
      },
      {
        id: 'filtered',
        title: 'Open roles: filtered',
        route: '/careers',
        fullPage: false,
        themes: ['light'],
        note: 'Engineering chosen in the Team select: the count under the search box reads "3 of 8 roles", with "Clear filters" at the end of its line.',
        setup: async (page) => {
          const main = page.getByRole('main')
          await main.getByRole('combobox', { name: 'Team', exact: true }).click()
          await page.getByRole('option', { name: 'Engineering', exact: true }).click()
          await page.getByRole('listbox').waitFor({ state: 'hidden' })
          await main.getByText('3 of 8 roles', { exact: true }).first().waitFor()
          await showRoles(page)
        },
      },
      {
        id: 'empty',
        title: 'Open roles: no match',
        route: '/careers?q=sales&location=africa',
        fullPage: false,
        themes: ['light'],
        note: 'Opened at ?q=sales&location=africa: nothing matches, and the dashed box offers the one "Clear filters".',
        setup: async (page) => {
          // The prerendered page has no query: the empty result appears once the browser has read it.
          await page.getByText('No open roles match', { exact: true }).waitFor()
          await showRoles(page)
        },
      },
      {
        id: 'apply-errors',
        title: 'Apply: errors',
        route: ROLE,
        fullPage: false,
        themes: ['light'],
        note: 'After Send on the empty form: each required field says what is missing, the drop zone included, and Full name has focus.',
        setup: async (page) => {
          await showApplyCard(page)
          await applyForm(page).getByRole('button', { name: 'Send application' }).click()
          await applyForm(page).getByText('Attach your CV.', { exact: true }).waitFor()
        },
      },
      {
        id: 'apply-file',
        title: 'Apply: a CV chosen',
        route: ROLE,
        fullPage: false,
        themes: ['light'],
        note: 'A PDF chosen: its row, with "Replace" and remove, takes the drop zone’s place, and the rule stays under it.',
        setup: async (page) => {
          await showApplyCard(page)
          await pickCv(page, CV_PDF)
          await applyForm(page).getByRole('button', { name: 'Replace', exact: true }).waitFor()
        },
      },
      {
        id: 'apply-refused',
        title: 'Apply: a file refused',
        route: ROLE,
        fullPage: false,
        themes: ['light'],
        note: 'A zip picked: the drop zone stays, in the error colour, and the line under it names the file and the rule.',
        setup: async (page) => {
          await showApplyCard(page)
          await pickCv(page, {
            name: 'portfolio.zip',
            mimeType: 'application/zip',
            buffer: Buffer.alloc(2048, 1),
          })
          await applyForm(page)
            .getByText('portfolio.zip was not added: use one PDF or Word file up to 5 MB.', {
              exact: true,
            })
            .waitFor()
        },
      },
      {
        id: 'apply-sent',
        title: 'Apply: sent',
        route: ROLE,
        fullPage: false,
        themes: ['light'],
        note: 'After a send: the confirmation replaces the card’s heading, line and form, its heading focused.',
        setup: async (page) => {
          await showApplyCard(page)
          const form = applyForm(page)
          const field = (name: string) => form.getByRole('textbox', { name, exact: true })
          await field('Full name').fill('Priya Raman')
          await field('Email').fill('priya@northwind.example')
          await field('Where are you based?').fill('Lisbon, Portugal')
          await pickCv(page, CV_PDF)
          await form.getByRole('button', { name: 'Send application' }).click()
          // The mock handler answers after 600 ms.
          await page.getByRole('heading', { level: 2, name: 'Application sent' }).waitFor()
          // The card is shorter now: bring it back to where it was.
          await showApplyCard(page)
        },
      },
    ],
  },
  {
    id: 'deployments',
    title: 'Deployments pages',
    description:
      'The Deployments list with its cluster and namespace scope, the create page, and the detail page with its Overview, YAML (CodeMirror editor and schema browser) and Events tabs.',
    guide: '../deployments-pages.md',
    shots: [
      { id: 'list', title: 'Deployments list', route: '/deployments' },
      { id: 'new', title: 'Create deployment', route: '/deployments/new' },
      { id: 'overview', title: 'Deployment: Overview', route: DEPLOYMENT, heading: 'checkout-api' },
      {
        id: 'yaml',
        title: 'Deployment: YAML',
        route: `${DEPLOYMENT}/yaml`,
        heading: 'checkout-api',
        note: 'With the schema browser open.',
        setup: async (page) => {
          await page.getByRole('button', { name: 'Schema', exact: true }).click()
          await page.getByRole('complementary', { name: 'Schema' }).waitFor()
        },
      },
      {
        id: 'events',
        title: 'Deployment: Events',
        route: `${DEPLOYMENT}/events`,
        heading: 'checkout-api',
      },
    ],
  },
  {
    id: 'blog',
    title: 'Blog pages',
    description:
      'The three blog variations, each an index and a post page with comments: Editorial list, Magazine grid and Journal with a rail.',
    guide: '../blog-pages.md',
    shots: [
      {
        id: 'editorial-list',
        title: 'Editorial list',
        route: '/blog/editorial-list',
      },
      {
        id: 'editorial-list-post',
        title: 'Editorial list: post',
        route: `/blog/editorial-list/${POST}`,
      },
      { id: 'magazine-grid', title: 'Magazine grid', route: '/blog/magazine-grid' },
      {
        id: 'magazine-grid-post',
        title: 'Magazine grid: post',
        route: `/blog/magazine-grid/${POST}`,
      },
      { id: 'journal-rail', title: 'Journal with a rail', route: '/blog/journal-rail' },
      {
        id: 'journal-rail-post',
        title: 'Journal with a rail: post',
        route: `/blog/journal-rail/${POST}`,
      },
    ],
  },
  {
    id: 'forum',
    title: 'Forum pages',
    description:
      'Three forum variations (Boards, Discussions feed, Q&A desk), each with a front page, a category page, a topic page and a composer.',
    guide: '../forum-pages.md',
    shots: [
      { id: 'boards', title: 'Boards', route: '/forum/boards' },
      {
        id: 'boards-category',
        title: 'Boards: category',
        route: '/forum/boards/c/kemo-console',
      },
      {
        id: 'boards-topic',
        title: 'Boards: topic',
        route: `/forum/boards/t/${THREAD}`,
        heading: THREAD_TITLE,
      },
      { id: 'boards-new', title: 'Boards: new topic', route: '/forum/boards/new' },
      { id: 'discussions', title: 'Discussions feed', route: '/forum/discussions' },
      {
        id: 'discussions-category',
        title: 'Discussions feed: category',
        route: '/forum/discussions/c/kemo-console',
      },
      {
        id: 'discussions-topic',
        title: 'Discussions feed: topic',
        route: `/forum/discussions/t/${THREAD}`,
        heading: THREAD_TITLE,
      },
      {
        id: 'discussions-new',
        title: 'Discussions feed: new discussion',
        route: '/forum/discussions/new',
      },
      { id: 'qa', title: 'Q&A desk', route: '/forum/qa' },
      { id: 'qa-category', title: 'Q&A desk: category', route: '/forum/qa/c/kemo-console' },
      {
        id: 'qa-topic',
        title: 'Q&A desk: topic',
        route: `/forum/qa/t/${THREAD}`,
        heading: THREAD_TITLE,
      },
      { id: 'qa-new', title: 'Q&A desk: ask a question', route: '/forum/qa/new' },
    ],
  },
  {
    id: 'components',
    title: 'Component pages',
    description:
      'The nine preview pages that render every variant of the Park UI components: buttons, forms, pickers, overlays, navigation, data display, surfaces, typography and layout.',
    guide: '../park-ui.md',
    // One shot per reference page, from the registry the pages and the tabs come from.
    shots: componentGroups.map((group) => ({
      id: group.id,
      title: group.title,
      route: `/components/${group.id}`,
      ...componentShotExtras[group.id],
    })),
  },
]
