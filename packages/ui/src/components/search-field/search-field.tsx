import type { RefObject } from 'react'
import { HStack, styled } from '../../../styled-system/jsx'
import { Button, Input } from '../ui'

export interface SearchBinding {
  value: string
  onChange: (value: string) => void
  onSubmit: () => void
  inputRef?: RefObject<HTMLInputElement | null>
}

export interface SearchFieldProps {
  binding: SearchBinding
  placeholder: string
  size?: 'sm' | 'lg'
  /** The accessible name of the form and the input; defaults to the placeholder. */
  label?: string
}

/** A search form; at `lg` a Search button follows the input. */
export function SearchField({ binding, placeholder, size = 'sm', label }: SearchFieldProps) {
  const name = label ?? placeholder
  return (
    <styled.form
      role="search"
      aria-label={name}
      w={size === 'lg' ? 'full' : '14rem'}
      onSubmit={(e) => {
        e.preventDefault()
        binding.onSubmit()
      }}
    >
      <HStack gap="2">
        <Input
          type="search"
          // Literal values, so Panda records both input sizes.
          size={size === 'lg' ? 'lg' : 'sm'}
          placeholder={placeholder}
          aria-label={name}
          value={binding.value}
          onChange={(e) => binding.onChange(e.target.value)}
          ref={binding.inputRef}
        />
        {size === 'lg' ? (
          <Button type="submit" size="lg">
            Search
          </Button>
        ) : null}
      </HStack>
    </styled.form>
  )
}
