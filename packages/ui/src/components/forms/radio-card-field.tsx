'use client'
import { type ReactNode, useId } from 'react'
import { Box } from '../../../styled-system/jsx'
import { css } from '../../../styled-system/css'
import { Field, RadioCardGroup, Text } from '../ui'
import { FieldMessages } from './form-fields'

export interface RadioCardOption {
  value: string
  label: string
  description?: string
}

export interface RadioCardFieldProps {
  label: string
  options: RadioCardOption[]
  value: string
  onChange: (value: string) => void
  helper?: ReactNode
  error?: string
  /** `2` (default): two across from `md`, one below. `1`: one across at every width. */
  columns?: 1 | 2
  /** Goes to the hidden inputs, so the field can take part in a native form. */
  name?: string
}

const oneColumn = css({ display: 'grid', gridTemplateColumns: '1fr', gap: '3' })
const twoColumns = css({
  display: 'grid',
  gridTemplateColumns: { base: '1fr', md: 'repeat(2, 1fr)' },
  gap: '3',
})

/**
 * A labelled radio group drawn as cards (Park's `RadioCardGroup`): each card shows the option's
 * label and an optional description. Label, helper and error follow `RadioField`. Bind it with
 * `Controller`.
 */
export function RadioCardField({
  label,
  options,
  value,
  onChange,
  helper,
  error,
  columns = 2,
  name,
}: RadioCardFieldProps) {
  return (
    <Field.Root invalid={!!error}>
      <Field.Context>
        {(field) => (
          <RadioCardGroup.Root
            value={value}
            name={name}
            invalid={!!error}
            aria-invalid={error ? true : undefined}
            onValueChange={(details) => onChange(details.value ?? '')}
            aria-describedby={field.ariaDescribedby}
          >
            <RadioCardGroup.Label>{label}</RadioCardGroup.Label>
            <Box className={columns === 1 ? oneColumn : twoColumns}>
              {options.map((option) => (
                <RadioCardItem key={option.value} option={option} />
              ))}
            </Box>
          </RadioCardGroup.Root>
        )}
      </Field.Context>
      <FieldMessages helper={helper} error={error} />
    </Field.Root>
  )
}

/** One card; the description is tied to the radio as its accessible description. */
function RadioCardItem({ option }: { option: RadioCardOption }) {
  const descriptionId = useId()
  return (
    <RadioCardGroup.Item value={option.value} alignItems="flex-start">
      <Box display="flex" flexDirection="column" gap="1">
        <RadioCardGroup.ItemText>{option.label}</RadioCardGroup.ItemText>
        {option.description ? (
          <Text as="span" id={descriptionId} textStyle="sm" color="fg.muted">
            {option.description}
          </Text>
        ) : null}
      </Box>
      <RadioCardGroup.ItemControl />
      <RadioCardGroup.ItemHiddenInput
        aria-describedby={option.description ? descriptionId : undefined}
      />
    </RadioCardGroup.Item>
  )
}
