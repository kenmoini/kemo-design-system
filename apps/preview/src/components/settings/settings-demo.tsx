'use client'
import type { SettingsTabId } from '@/lib/mock-settings'
import { AppearanceTab } from './appearance-tab'
import { DataTab } from './data-tab'
import { NotificationsTab } from './notifications-tab'
import { ProfileTab } from './profile-tab'
import { SecurityTab } from './security-tab'

/** One tab's content, wired to the shell's state. The `[[...tab]]` page renders it. */
export function SettingsDemo({ tab }: Readonly<{ tab: SettingsTabId }>) {
  switch (tab) {
    case 'profile':
      return <ProfileTab />
    case 'appearance':
      return <AppearanceTab />
    case 'security':
      return <SecurityTab />
    case 'notifications':
      return <NotificationsTab />
    case 'data':
      return <DataTab />
  }
}
