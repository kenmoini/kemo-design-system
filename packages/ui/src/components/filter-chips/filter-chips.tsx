import { HStack } from '../../../styled-system/jsx'
import { Button } from '../ui'

export type FilterChipsProps<T extends string> = {
  /** Accessible name of the group. */
  label: string
  options: readonly { id: T; label: string }[]
  value: T
  onChange: (id: T) => void
  size?: 'xs' | 'sm'
  /** Wrap onto further lines when the chips do not fit (default true). */
  wrap?: boolean
}

/** A row of toggle buttons that picks one of a few options. */
export function FilterChips<T extends string>({
  label,
  options,
  value,
  onChange,
  size = 'sm',
  wrap = true,
}: FilterChipsProps<T>) {
  return (
    <HStack role="group" aria-label={label} gap="2" flexWrap={wrap ? 'wrap' : undefined}>
      {options.map((o) => (
        <Button
          key={o.id}
          // Literal values, so Panda records both sizes.
          size={size === 'xs' ? 'xs' : 'sm'}
          variant={value === o.id ? 'solid' : 'outline'}
          aria-pressed={value === o.id}
          onClick={() => onChange(o.id)}
        >
          {o.label}
        </Button>
      ))}
    </HStack>
  )
}
