'use client'
import { EmptyState } from '@kemo/ui'
import type { SettingsTabId } from '@/lib/mock-settings'
import { AppearanceTab } from './appearance-tab'
import { ProfileTab } from './profile-tab'

/** One tab's content, wired to the shell's state. The `[[...tab]]` page renders it. */
export function SettingsDemo({ tab }: Readonly<{ tab: SettingsTabId }>) {
  switch (tab) {
    case 'profile':
      return <ProfileTab />
    case 'appearance':
      return <AppearanceTab />
    case 'security':
      return (
        <EmptyState message="Two-step verification and your signed-in sessions will be here." />
      )
    case 'notifications':
      return <EmptyState message="Where and when alerts reach you will be set here." />
    case 'data':
      return <EmptyState message="Exporting your audit trail and sending feedback will be here." />
  }
}
