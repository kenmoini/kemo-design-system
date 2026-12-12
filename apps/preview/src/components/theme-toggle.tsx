'use client'
import { Switch } from '@kenmoini/ui'
import { useTheme } from 'next-themes'
import { useSyncExternalStore } from 'react'

const subscribe = () => () => {}

/**
 * The preview's theme control: a switch named "Dark theme", on while the dark theme shows. The
 * switch's own position says which theme is active, so its label never has to change.
 */
export function ThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme()
  // False on the server and during hydration, true afterwards: next-themes only knows the theme
  // on the client, so the first render must not depend on it (the switch is drawn off until then).
  const mounted = useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  )
  const dark = mounted && resolvedTheme === 'dark'

  return (
    <Switch.Root
      data-testid="theme-toggle"
      checked={dark}
      onCheckedChange={({ checked }) => setTheme(checked ? 'dark' : 'light')}
    >
      <Switch.HiddenInput />
      <Switch.Control />
      <Switch.Label>Dark theme</Switch.Label>
    </Switch.Root>
  )
}
