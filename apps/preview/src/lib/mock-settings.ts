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
