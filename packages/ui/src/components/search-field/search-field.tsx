'use client'
import { SearchIcon, XIcon } from 'lucide-react'
import { type RefObject, useCallback, useRef } from 'react'
import { css } from '../../../styled-system/css'
import { HStack, styled } from '../../../styled-system/jsx'
import { Button, IconButton, Input, InputGroup } from '../ui'

export interface SearchBinding {
  value: string
  onChange: (value: string) => void
  onSubmit: () => void
  inputRef?: RefObject<HTMLInputElement | null>
}

export interface SearchFieldProps {
  binding: SearchBinding
  placeholder: string
  size?: 'sm' | 'md' | 'lg'
  /** The accessible name of the form and the input; defaults to the placeholder. */
  label?: string
  /**
   * A clear button inside the field's end, shown while the input holds text: it is named `label`,
   * calls `onClear` and leaves focus in the input. The browser's own clear glyph is hidden.
   * Only at `md`: at `sm` and `lg` it is ignored and the field renders as without it.
   */
  clear?: { label: string; onClear: () => void }
}

// `type="search"` draws its own clear glyph in Chromium and WebKit; hidden when `clear` replaces it.
const noNativeClear = css({
  '&::-webkit-search-cancel-button': { appearance: 'none', display: 'none' },
})
// The end padding the group adds only while the clear button is there, kept always so the text
// does not shift when the first character appears.
const roomForClear = css({ paddingInlineEnd: '9!' })
// The magnifier's wrapper sits over the input's start: a click through it reaches the input.
const clicksPassStart = css({ '& > [data-slot=element]:first-child': { pointerEvents: 'none' } })

/**
 * A search form. `sm` is 14rem wide; `lg` fills its container and a Search button follows the
 * input; `md` fills its container with a magnifier at the start, no button, and the input as tall
 * as a `SelectField` trigger, for a row of filters.
 */
export function SearchField({ binding, placeholder, size = 'sm', label, clear }: SearchFieldProps) {
  const name = label ?? placeholder
  const own = useRef<HTMLInputElement | null>(null)
  const { inputRef } = binding
  const setRef = useCallback(
    (node: HTMLInputElement | null) => {
      own.current = node
      if (inputRef) inputRef.current = node
    },
    [inputRef],
  )
  const clearing = size === 'md' ? clear : undefined
  const input = (
    <Input
      type="search"
      // Literal values, so Panda records the three input sizes.
      size={size === 'lg' ? 'lg' : size === 'md' ? 'md' : 'sm'}
      placeholder={placeholder}
      aria-label={name}
      value={binding.value}
      onChange={(e) => binding.onChange(e.target.value)}
      ref={setRef}
      className={clearing ? `${noNativeClear} ${roomForClear}` : undefined}
    />
  )
  return (
    <styled.form
      role="search"
      aria-label={name}
      w={size === 'sm' ? '14rem' : 'full'}
      onSubmit={(e) => {
        e.preventDefault()
        binding.onSubmit()
      }}
    >
      {size === 'md' ? (
        <InputGroup
          size="md"
          className={clicksPassStart}
          startElement={<SearchIcon aria-hidden="true" />}
          endElement={
            clearing && binding.value ? (
              <IconButton
                type="button"
                variant="plain"
                size="xs"
                aria-label={clearing.label}
                onClick={() => {
                  clearing.onClear()
                  own.current?.focus()
                }}
              >
                <XIcon aria-hidden="true" />
              </IconButton>
            ) : undefined
          }
        >
          {input}
        </InputGroup>
      ) : (
        <HStack gap="2">
          {input}
          {size === 'lg' ? (
            <Button type="submit" size="lg">
              Search
            </Button>
          ) : null}
        </HStack>
      )}
    </styled.form>
  )
}
