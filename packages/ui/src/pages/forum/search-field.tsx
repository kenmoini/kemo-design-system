import { SearchField as SharedSearchField } from '../../components/search-field/search-field'
import type { SearchBinding } from '../../components/search-field/search-field'
import { vocabulary } from './content'
import type { ForumVariant } from './types'

export type { SearchBinding }

export interface SearchFieldProps {
  variant: ForumVariant
  binding: SearchBinding
  size?: 'sm' | 'lg'
  label?: string
}

/** The forum search form, worded by the variant's vocabulary. */
export function SearchField({ variant, binding, size, label }: SearchFieldProps) {
  return (
    <SharedSearchField
      binding={binding}
      placeholder={label ?? vocabulary[variant].searchPlaceholder}
      size={size}
      label={label}
    />
  )
}
