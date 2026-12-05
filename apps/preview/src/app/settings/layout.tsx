import type { ReactNode } from 'react'
import { SettingsShell } from '@/components/settings/settings-shell'

// The shell, the header, the tab strip and the demo's state live here, above the `[[...tab]]`
// page: Next remounts a page when its params change, so state held in the page would reset on
// every tab switch (and focus would leave the tab that was clicked).
export default function SettingsLayout({ children }: Readonly<{ children: ReactNode }>) {
  return <SettingsShell>{children}</SettingsShell>
}
