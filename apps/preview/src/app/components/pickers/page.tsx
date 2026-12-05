import type { Metadata } from 'next'
import {
  ColorPickerExamples,
  ComboboxExamples,
  DatePickerExamples,
  RatingGroupExamples,
  SelectExamples,
  SliderExamples,
} from '@/components/reference/pickers-examples'
import { ComponentSection } from '@/components/reference/component-section'
import { ReferenceShell } from '@/components/reference/reference-shell'

export const metadata: Metadata = { title: 'Pickers · Components' }

export default function PickersPage() {
  return (
    <ReferenceShell group="pickers">
      <ComponentSection title="Select">
        <SelectExamples />
      </ComponentSection>
      <ComponentSection title="Combobox">
        <ComboboxExamples />
      </ComponentSection>
      <ComponentSection title="Date picker">
        <DatePickerExamples />
      </ComponentSection>
      <ComponentSection title="Color picker">
        <ColorPickerExamples />
      </ComponentSection>
      <ComponentSection title="Slider">
        <SliderExamples />
      </ComponentSection>
      <ComponentSection title="Rating group">
        <RatingGroupExamples />
      </ComponentSection>
    </ReferenceShell>
  )
}
