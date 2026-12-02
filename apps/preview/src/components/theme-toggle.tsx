'use client'
import { Button } from '@kemo/ui'
import { MoonIcon, SunIcon } from 'lucide-react'
import { useTheme } from 'next-themes'
import { useSyncExternalStore } from 'react'

const subscribe = () => () => {}

export function ThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme()
  // The name stays "Dark theme" and aria-pressed carries the state; the icon shows it too.
  // False on the server and during hydration, true afterwards: next-themes only knows the theme
  // on the client, so the first render must not depend on it.
  const mounted = useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  )
  const dark = mounted && resolvedTheme === 'dark'

  return (
    <Button
      variant="outline"
      size="sm"
      data-testid="theme-toggle"
      aria-pressed={mounted ? dark : undefined}
      onClick={() => setTheme(dark ? 'light' : 'dark')}
    >
      {dark ? <MoonIcon aria-hidden /> : <SunIcon aria-hidden />}
      Dark theme
    </Button>
  )
}
