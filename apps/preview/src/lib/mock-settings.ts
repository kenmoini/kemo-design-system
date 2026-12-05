// Static mock data for the preview's Settings demo (`/settings`). Plain values only: nothing here
// reads the clock or draws a random number, so the server and client renders match. What changes
// is the state in `./settings-reducer`.

/** The demo's own "today" (UTC): every date the demo shows or picks is relative to it. */
export const SETTINGS_TODAY = '2026-12-05'

/** The five tabs, in order; each is its own route. */
export const settingsTabs = [
  { id: 'profile', label: 'Profile' },
  { id: 'appearance', label: 'Appearance' },
  { id: 'security', label: 'Security' },
  { id: 'notifications', label: 'Notifications' },
  { id: 'data', label: 'Data' },
] as const

export type SettingsTabId = (typeof settingsTabs)[number]['id']

/** A tab's URL: `/settings` for Profile, `/settings/<id>` for the others. */
export const tabHref = (id: SettingsTabId): string =>
  id === 'profile' ? '/settings' : `/settings/${id}`

// Profile

export interface ProfileValues {
  displayName: string
  /** A host name without a scheme: the field shows `https://` in front of it. */
  website: string
  /** The picture chosen in the drop zone: its file name and the object URL that shows it. */
  avatar?: { name: string; url: string }
}

/** The signed-in user's id: read-only, with a Copy button. */
export const USER_ID = 'usr_8f2c41'

export const profileDefaults: ProfileValues = {
  displayName: 'Ken Moini',
  website: 'kemo.example',
}

// Appearance

export type ThemeChoice = 'light' | 'dark' | 'system'
export type LayoutChoice = 'comfortable' | 'compact' | 'wide'

export interface AppearanceValues {
  theme: ThemeChoice
  /** A hex colour, `#rrggbb` in lower case. */
  accent: string
  layout: LayoutChoice
  /** In pixels, from `TEXT_SIZE.min` to `TEXT_SIZE.max`. */
  textSize: number
}

export const TEXT_SIZE = { min: 12, max: 18 } as const

export const appearanceDefaults: AppearanceValues = {
  theme: 'system',
  accent: '#202020',
  layout: 'comfortable',
  textSize: 14,
}

export const themeOptions: { value: ThemeChoice; label: string }[] = [
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
  { value: 'system', label: 'System' },
]

export const layoutOptions: { value: LayoutChoice; label: string; description: string }[] = [
  { value: 'comfortable', label: 'Comfortable', description: 'Roomy rows' },
  { value: 'compact', label: 'Compact', description: 'More per screen' },
  { value: 'wide', label: 'Wide', description: 'Full-width tables' },
]

/** The colour picker's swatches; the first is the default accent. */
export const accentSwatches: { value: string; name: string }[] = [
  { value: '#202020', name: 'Graphite' },
  { value: '#2563eb', name: 'Blue' },
  { value: '#15803d', name: 'Green' },
  { value: '#b45309', name: 'Amber' },
  { value: '#dc2626', name: 'Red' },
  { value: '#7c3aed', name: 'Violet' },
]

/** The two rows of the Appearance card's preview strip. */
export const previewRows: { name: string; status: string }[] = [
  { name: 'checkout-api', status: 'Healthy' },
  { name: 'billing-worker', status: 'Deploying' },
]

// Security

/** The recovery codes: fixed, so every render and every screenshot shows the same ones. */
export const RECOVERY_CODES = [
  'k7fq-22mx',
  'p9dn-4hc8',
  'w3rt-8ylv',
  'b6zs-1qke',
  'm2xj-7gup',
  'h5vc-9tnw',
] as const

/** A device signed in to the console. */
export interface Session {
  id: string
  device: string
  browser: string
  /** The browser's version, shown in the hover card. */
  version: string
  place: string
  /** When it signed in: an ISO date-time in UTC. */
  signedInAt: string
  /** The device the demo runs on: it is never signed out from here. */
  current: boolean
}

export interface SecurityValues {
  twoStep: boolean
  sessions: Session[]
}

export const securityDefaults: SecurityValues = {
  twoStep: false,
  sessions: [
    {
      id: 'macbook-chrome',
      device: 'MacBook Pro',
      browser: 'Chrome',
      version: '143',
      place: 'London, UK',
      signedInAt: '2026-12-02T09:14:00Z',
      current: true,
    },
    {
      id: 'iphone-safari',
      device: 'iPhone',
      browser: 'Safari',
      version: '26.1',
      place: 'Lisbon, Portugal',
      signedInAt: '2026-11-30T21:05:00Z',
      current: false,
    },
    {
      id: 'thinkpad-firefox',
      device: 'ThinkPad',
      browser: 'Firefox',
      version: '146',
      place: 'Berlin, Germany',
      signedInAt: '2026-11-24T07:48:00Z',
      current: false,
    },
  ],
}

/** A session's name in its row, its popover and its toast: "iPhone · Safari". */
export const sessionName = (session: Session): string => `${session.device} · ${session.browser}`

// Notifications

export type Channel = 'email' | 'slack' | 'sms'

/** The channels, in the order they are shown and stored. */
export const channelOptions: { value: Channel; label: string }[] = [
  { value: 'email', label: 'Email' },
  { value: 'slack', label: 'Slack' },
  { value: 'sms', label: 'SMS' },
]

/** The time zones the combobox offers (IANA names). */
export const timeZones: string[] = [
  'Europe/London',
  'Europe/Lisbon',
  'Europe/Berlin',
  'Europe/Helsinki',
  'America/New_York',
  'America/Chicago',
  'America/Denver',
  'America/Los_Angeles',
  'America/Sao_Paulo',
  'Asia/Kolkata',
  'Asia/Singapore',
  'Asia/Tokyo',
  'Australia/Sydney',
]

/** The accordion's groups of events, each switched on or off by itself. */
export const eventGroups: { id: string; label: string; events: { id: string; label: string }[] }[] =
  [
    {
      id: 'deployments',
      label: 'Deployments',
      events: [
        { id: 'rolloutFails', label: 'A rollout fails' },
        { id: 'rolloutFinishes', label: 'A rollout finishes' },
        { id: 'rollbackStarts', label: 'A rollback starts' },
      ],
    },
    {
      id: 'incidents',
      label: 'Incidents',
      events: [
        { id: 'incidentOpens', label: 'An incident opens' },
        { id: 'incidentResolved', label: 'An incident is resolved' },
        { id: 'weeklyDigest', label: 'Weekly digest' },
      ],
    },
    {
      id: 'access',
      label: 'Access changes',
      events: [
        { id: 'memberJoins', label: 'Someone joins the workspace' },
        { id: 'roleChanges', label: 'A role changes' },
        { id: 'apiKeyCreated', label: 'An API key is created' },
      ],
    },
  ]

export interface NotificationValues {
  channels: Channel[]
  /** One of `timeZones`. */
  timeZone: string
  /** An ISO date, never before `SETTINGS_TODAY`. */
  pauseUntil: string
  /** Each event's switch, by the event's id. */
  events: Record<string, boolean>
}

export const notificationDefaults: NotificationValues = {
  channels: ['email', 'slack'],
  timeZone: 'Europe/London',
  pauseUntil: '2026-12-12',
  events: {
    rolloutFails: true,
    rolloutFinishes: false,
    rollbackStarts: true,
    incidentOpens: true,
    incidentResolved: true,
    weeklyDigest: false,
    memberJoins: true,
    roleChanges: true,
    apiKeyCreated: false,
  },
}

// Data

/** A span of days, both ends included, as ISO dates. */
export interface DateRange {
  from: string
  to: string
}

export interface DataValues {
  /** The export's range; none while only one end (or neither) is picked. */
  range: DateRange | null
  /** The export's delimiter, under "Advanced options". */
  delimiter: Delimiter
  /** Whether the export includes system events, under "Advanced options". */
  systemEvents: boolean
  /** The feedback rating, 0 (none yet) to `RATING_MAX`. */
  stars: number
}

export const RATING_MAX = 5

export const dataDefaults: DataValues = {
  range: { from: '2026-11-01', to: '2026-11-30' },
  delimiter: 'comma',
  systemEvents: false,
  stars: 0,
}

/** The export's range presets: the last `days` days, ending today. */
export const exportPresets: { label: string; days: number }[] = [
  { label: 'Last 7 days', days: 7 },
  { label: 'Last 30 days', days: 30 },
]

export type Delimiter = 'comma' | 'semicolon' | 'tab'

export const delimiterOptions: { value: Delimiter; label: string }[] = [
  { value: 'comma', label: 'Comma' },
  { value: 'semicolon', label: 'Semicolon' },
  { value: 'tab', label: 'Tab' },
]
