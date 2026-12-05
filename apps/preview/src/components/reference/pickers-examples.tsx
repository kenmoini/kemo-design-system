'use client'

import {
  Button,
  ColorPicker,
  Combobox,
  createListCollection,
  DatePicker,
  IconButton,
  Input,
  parseColor,
  parseDate,
  Portal,
  RatingGroup,
  Select,
  Slider,
  Text,
} from '@kemo/ui'
import { CalendarIcon, ChevronLeftIcon, ChevronRightIcon } from 'lucide-react'
import { Box, Stack } from '../../../styled-system/jsx'
import { ExampleRow } from './example-row'

const frameworks = createListCollection({
  items: [
    { label: 'React', value: 'react' },
    { label: 'Vue', value: 'vue' },
    { label: 'Svelte', value: 'svelte' },
    { label: 'Solid', value: 'solid' },
  ],
})

const fruits = createListCollection({
  items: [
    { label: 'Apple', value: 'apple' },
    { label: 'Banana', value: 'banana' },
    { label: 'Cherry', value: 'cherry' },
    { label: 'Grape', value: 'grape' },
  ],
})

const selectVariants = ['outline', 'surface'] as const
const comboboxVariants = ['outline', 'surface', 'subtle'] as const
const fieldSizes = ['xs', 'sm', 'md', 'lg', 'xl'] as const
const sliderSizes = ['sm', 'md', 'lg'] as const
const ratingSizes = ['xs', 'sm', 'md', 'lg', 'xl'] as const

// "Today" of the demo is 2026-12-05; the presets are explicit so nothing reads the clock.
const today = parseDate('2026-12-05')
const rangePresets = [
  { label: 'Last 7 days', value: [parseDate('2026-11-29'), today] },
  { label: 'Last 30 days', value: [parseDate('2026-11-06'), today] },
]

// jsx-a11y/aria-proptypes rejects an array literal in `aria-label`; Slider takes one name per thumb.
const verticalNames = ['Level (vertical)']
const swatches = ['#ef4444', '#f59e0b', '#22c55e', '#3b82f6', '#7c3aed']

interface FieldExampleProps {
  label: string
  size?: (typeof fieldSizes)[number]
  disabled?: boolean
  invalid?: boolean
}

function SelectExample({
  label,
  variant,
  size,
  disabled,
  invalid,
}: Readonly<FieldExampleProps & { variant?: (typeof selectVariants)[number] }>) {
  return (
    <Select.Root
      collection={frameworks}
      defaultValue={['react']}
      variant={variant}
      size={size}
      disabled={disabled}
      invalid={invalid}
      positioning={{ sameWidth: true }}
      width="44"
    >
      <Select.Label>{label}</Select.Label>
      <Select.Control>
        <Select.Trigger>
          <Select.ValueText placeholder="Choose one" />
          <Select.Indicator />
        </Select.Trigger>
      </Select.Control>
      <Portal>
        <Select.Positioner>
          <Select.Content>
            {frameworks.items.map((item) => (
              <Select.Item key={item.value} item={item}>
                <Select.ItemText>{item.label}</Select.ItemText>
                <Select.ItemIndicator />
              </Select.Item>
            ))}
          </Select.Content>
        </Select.Positioner>
      </Portal>
      <Select.HiddenSelect />
    </Select.Root>
  )
}

export function SelectExamples() {
  return (
    <Stack gap="6">
      <ExampleRow label="Variants">
        {selectVariants.map((variant) => (
          <SelectExample key={variant} label={`Select (${variant})`} variant={variant} />
        ))}
      </ExampleRow>
      <ExampleRow label="Sizes">
        {fieldSizes.map((size) => (
          <SelectExample key={size} label={`Select (${size})`} size={size} />
        ))}
      </ExampleRow>
      <ExampleRow label="States">
        <SelectExample label="Select (disabled)" disabled />
        <SelectExample label="Select (invalid)" invalid />
      </ExampleRow>
    </Stack>
  )
}

function ComboboxExample({
  label,
  variant,
  size,
  disabled,
  invalid,
}: Readonly<FieldExampleProps & { variant?: (typeof comboboxVariants)[number] }>) {
  return (
    <Combobox.Root
      collection={fruits}
      defaultValue={['apple']}
      defaultInputValue="Apple"
      variant={variant}
      size={size}
      disabled={disabled}
      invalid={invalid}
      positioning={{ sameWidth: true }}
      width="44"
    >
      <Combobox.Label>{label}</Combobox.Label>
      <Combobox.Control>
        <Combobox.Input placeholder="Pick a fruit" />
        <Combobox.IndicatorGroup>
          <Combobox.Trigger aria-label={`Open ${label}`} />
        </Combobox.IndicatorGroup>
      </Combobox.Control>
      <Portal>
        <Combobox.Positioner>
          <Combobox.Content>
            <Combobox.List>
              {fruits.items.map((item) => (
                <Combobox.Item key={item.value} item={item}>
                  <Combobox.ItemText>{item.label}</Combobox.ItemText>
                  <Combobox.ItemIndicator />
                </Combobox.Item>
              ))}
            </Combobox.List>
          </Combobox.Content>
        </Combobox.Positioner>
      </Portal>
    </Combobox.Root>
  )
}

export function ComboboxExamples() {
  return (
    <Stack gap="6">
      <ExampleRow label="Variants">
        {comboboxVariants.map((variant) => (
          <ComboboxExample key={variant} label={`Combobox (${variant})`} variant={variant} />
        ))}
      </ExampleRow>
      <ExampleRow label="Sizes">
        {fieldSizes.map((size) => (
          <ComboboxExample key={size} label={`Combobox (${size})`} size={size} />
        ))}
      </ExampleRow>
      <ExampleRow label="States">
        <ComboboxExample label="Combobox (disabled)" disabled />
        <ComboboxExample label="Combobox (invalid)" invalid />
      </ExampleRow>
    </Stack>
  )
}

function CalendarView({ view }: Readonly<{ view: 'day' | 'month' | 'year' }>) {
  return (
    <DatePicker.View view={view}>
      <DatePicker.Context>
        {(api) => (
          <>
            <DatePicker.ViewControl>
              <DatePicker.PrevTrigger asChild>
                <IconButton variant="plain" size="sm" aria-label={`Previous ${view}`}>
                  <ChevronLeftIcon />
                </IconButton>
              </DatePicker.PrevTrigger>
              <DatePicker.ViewTrigger asChild>
                <Button variant="plain" size="sm">
                  <DatePicker.RangeText />
                </Button>
              </DatePicker.ViewTrigger>
              <DatePicker.NextTrigger asChild>
                <IconButton variant="plain" size="sm" aria-label={`Next ${view}`}>
                  <ChevronRightIcon />
                </IconButton>
              </DatePicker.NextTrigger>
            </DatePicker.ViewControl>
            {view === 'day' ? (
              <DatePicker.Table>
                <DatePicker.TableHead>
                  <DatePicker.TableRow>
                    {api.weekDays.map((day) => (
                      <DatePicker.TableHeader key={day.short}>{day.narrow}</DatePicker.TableHeader>
                    ))}
                  </DatePicker.TableRow>
                </DatePicker.TableHead>
                <DatePicker.TableBody>
                  {api.weeks.map((week, index) => (
                    <DatePicker.TableRow key={index}>
                      {week.map((day) => (
                        <DatePicker.TableCell key={day.toString()} value={day}>
                          <DatePicker.TableCellTrigger>{day.day}</DatePicker.TableCellTrigger>
                        </DatePicker.TableCell>
                      ))}
                    </DatePicker.TableRow>
                  ))}
                </DatePicker.TableBody>
              </DatePicker.Table>
            ) : (
              <DatePicker.Table columns={4}>
                <DatePicker.TableBody>
                  {(view === 'month'
                    ? api.getMonthsGrid({ columns: 4, format: 'short' })
                    : api.getYearsGrid({ columns: 4 })
                  ).map((row, index) => (
                    <DatePicker.TableRow key={index}>
                      {row.map((cell) => (
                        <DatePicker.TableCell key={cell.value} value={cell.value}>
                          <DatePicker.TableCellTrigger>{cell.label}</DatePicker.TableCellTrigger>
                        </DatePicker.TableCell>
                      ))}
                    </DatePicker.TableRow>
                  ))}
                </DatePicker.TableBody>
              </DatePicker.Table>
            )}
          </>
        )}
      </DatePicker.Context>
    </DatePicker.View>
  )
}

function CalendarContent({ presets }: Readonly<{ presets?: boolean }>) {
  return (
    <Portal>
      <DatePicker.Positioner>
        <DatePicker.Content>
          {presets && (
            <Box display="flex" gap="2" paddingBottom="2">
              {rangePresets.map((preset) => (
                <DatePicker.PresetTrigger key={preset.label} value={preset.value} asChild>
                  <Button variant="outline" size="xs">
                    {preset.label}
                  </Button>
                </DatePicker.PresetTrigger>
              ))}
            </Box>
          )}
          <CalendarView view="day" />
          <CalendarView view="month" />
          <CalendarView view="year" />
        </DatePicker.Content>
      </DatePicker.Positioner>
    </Portal>
  )
}

export function DatePickerExamples() {
  return (
    <Stack gap="6">
      <ExampleRow label="Single date">
        <DatePicker.Root defaultValue={[today]} width="56">
          <DatePicker.Label>Start date</DatePicker.Label>
          <DatePicker.Control>
            <DatePicker.Input asChild>
              <Input />
            </DatePicker.Input>
            <DatePicker.Trigger asChild>
              <IconButton variant="outline" aria-label="Open calendar (single)">
                <CalendarIcon />
              </IconButton>
            </DatePicker.Trigger>
          </DatePicker.Control>
          <CalendarContent />
        </DatePicker.Root>
      </ExampleRow>
      <ExampleRow label="Range with presets">
        <DatePicker.Root
          selectionMode="range"
          defaultValue={[parseDate('2026-11-29'), today]}
          width="full"
          maxWidth="80"
        >
          <DatePicker.Label>Report period</DatePicker.Label>
          <DatePicker.Control>
            <DatePicker.Input index={0} asChild>
              <Input aria-label="Report period start" minWidth="0" />
            </DatePicker.Input>
            <DatePicker.Input index={1} asChild>
              <Input aria-label="Report period end" minWidth="0" />
            </DatePicker.Input>
            <DatePicker.Trigger asChild>
              <IconButton variant="outline" aria-label="Open calendar (range)">
                <CalendarIcon />
              </IconButton>
            </DatePicker.Trigger>
          </DatePicker.Control>
          <CalendarContent presets />
        </DatePicker.Root>
      </ExampleRow>
      <ExampleRow label="Limited to December 2026">
        <DatePicker.Root
          defaultValue={[parseDate('2026-12-10')]}
          min={parseDate('2026-12-01')}
          max={parseDate('2026-12-31')}
          width="56"
        >
          <DatePicker.Label>Delivery date</DatePicker.Label>
          <DatePicker.Control>
            <DatePicker.Input asChild>
              <Input />
            </DatePicker.Input>
            <DatePicker.Trigger asChild>
              <IconButton variant="outline" aria-label="Open calendar (limited)">
                <CalendarIcon />
              </IconButton>
            </DatePicker.Trigger>
          </DatePicker.Control>
          <CalendarContent />
        </DatePicker.Root>
      </ExampleRow>
      <ExampleRow label="States">
        <DatePicker.Root defaultValue={[today]} disabled width="56">
          <DatePicker.Label>Date (disabled)</DatePicker.Label>
          <DatePicker.Control>
            <DatePicker.Input asChild>
              <Input />
            </DatePicker.Input>
            <DatePicker.Trigger asChild>
              <IconButton variant="outline" aria-label="Open calendar (disabled)">
                <CalendarIcon />
              </IconButton>
            </DatePicker.Trigger>
          </DatePicker.Control>
          <CalendarContent />
        </DatePicker.Root>
        <DatePicker.Root defaultValue={[today]} invalid width="56">
          <DatePicker.Label>Date (invalid)</DatePicker.Label>
          <DatePicker.Control>
            <DatePicker.Input asChild>
              <Input />
            </DatePicker.Input>
            <DatePicker.Trigger asChild>
              <IconButton variant="outline" aria-label="Open calendar (invalid)">
                <CalendarIcon />
              </IconButton>
            </DatePicker.Trigger>
          </DatePicker.Control>
          <CalendarContent />
        </DatePicker.Root>
      </ExampleRow>
    </Stack>
  )
}

function ColorPickerExample({
  label,
  initial,
  withText,
  disabled,
}: Readonly<{ label: string; initial: string; withText?: boolean; disabled?: boolean }>) {
  return (
    <ColorPicker.Root defaultValue={parseColor(initial)} disabled={disabled}>
      <ColorPicker.Label>{label}</ColorPicker.Label>
      <ColorPicker.Control>
        <ColorPicker.Trigger asChild>
          <Button variant="outline">
            <ColorPicker.Context>
              {(api) => <ColorPicker.Swatch value={api.value} />}
            </ColorPicker.Context>
            {withText && <ColorPicker.ValueText />}
          </Button>
        </ColorPicker.Trigger>
      </ColorPicker.Control>
      <Portal>
        <ColorPicker.Positioner>
          <ColorPicker.Content>
            <ColorPicker.Area>
              <ColorPicker.AreaBackground />
              <ColorPicker.AreaThumb />
            </ColorPicker.Area>
            <ColorPicker.ChannelSlider channel="hue">
              <ColorPicker.ChannelSliderTrack />
              <ColorPicker.ChannelSliderThumb />
            </ColorPicker.ChannelSlider>
            <ColorPicker.ChannelSlider channel="alpha">
              <ColorPicker.TransparencyGrid size="8px" />
              <ColorPicker.ChannelSliderTrack />
              <ColorPicker.ChannelSliderThumb />
            </ColorPicker.ChannelSlider>
            <ColorPicker.View format="rgba">
              <ColorPicker.ChannelInput channel="hex" asChild>
                <Input size="sm" aria-label={`Hex (${label})`} />
              </ColorPicker.ChannelInput>
            </ColorPicker.View>
            <ColorPicker.SwatchGroup>
              {swatches.map((swatch) => (
                <ColorPicker.SwatchTrigger key={swatch} value={swatch} aria-label={swatch}>
                  <ColorPicker.Swatch value={swatch}>
                    <ColorPicker.SwatchIndicator>✓</ColorPicker.SwatchIndicator>
                  </ColorPicker.Swatch>
                </ColorPicker.SwatchTrigger>
              ))}
            </ColorPicker.SwatchGroup>
          </ColorPicker.Content>
        </ColorPicker.Positioner>
      </Portal>
      <ColorPicker.HiddenInput />
    </ColorPicker.Root>
  )
}

export function ColorPickerExamples() {
  return (
    <Stack gap="6">
      <ExampleRow label="Swatch trigger">
        <ColorPickerExample label="Accent colour" initial="#7c3aed" />
      </ExampleRow>
      <ExampleRow label="Swatch and value">
        <ColorPickerExample label="Brand colour" initial="#3b82f6" withText />
      </ExampleRow>
      <ExampleRow label="States">
        <ColorPickerExample label="Colour (disabled)" initial="#22c55e" disabled />
      </ExampleRow>
    </Stack>
  )
}

function SliderExample({
  label,
  size,
  value,
  names,
  marks,
  disabled,
}: Readonly<{
  label: string
  size?: (typeof sliderSizes)[number]
  value: number[]
  names: string[]
  marks?: { value: number; label: string }[]
  disabled?: boolean
}>) {
  return (
    <Slider.Root defaultValue={value} aria-label={names} size={size} disabled={disabled} width="56">
      <Slider.Label>{label}</Slider.Label>
      <Slider.Control>
        <Slider.Track>
          <Slider.Range />
        </Slider.Track>
        <Slider.Thumbs />
        {marks && <Slider.Marks marks={marks} />}
      </Slider.Control>
    </Slider.Root>
  )
}

export function SliderExamples() {
  return (
    <Stack gap="6">
      <ExampleRow label="Sizes">
        {sliderSizes.map((size) => (
          <SliderExample
            key={size}
            label={`Volume (${size})`}
            size={size}
            value={[40]}
            names={[`Volume (${size})`]}
          />
        ))}
      </ExampleRow>
      <ExampleRow label="Range and marks">
        <SliderExample
          label="Price range"
          value={[20, 70]}
          names={['Minimum price', 'Maximum price']}
        />
        <SliderExample
          label="Brightness"
          value={[50]}
          names={['Brightness']}
          marks={[
            { value: 0, label: '0' },
            { value: 50, label: '50' },
            { value: 100, label: '100' },
          ]}
        />
      </ExampleRow>
      <ExampleRow label="States">
        <SliderExample
          label="Volume (disabled)"
          value={[40]}
          names={['Volume (disabled)']}
          disabled
        />
      </ExampleRow>
      <ExampleRow label="Vertical">
        <Box height="48">
          <Slider.Root
            defaultValue={[60]}
            orientation="vertical"
            aria-label={verticalNames}
            height="full"
          >
            <Slider.Control>
              <Slider.Track>
                <Slider.Range />
              </Slider.Track>
              <Slider.Thumbs />
            </Slider.Control>
          </Slider.Root>
        </Box>
      </ExampleRow>
    </Stack>
  )
}

export function RatingGroupExamples() {
  return (
    <Stack gap="6">
      <ExampleRow label="Sizes">
        {ratingSizes.map((size) => (
          <RatingGroup.Root
            key={size}
            count={5}
            defaultValue={3}
            size={size}
            aria-label={`Rating (${size})`}
          >
            <RatingGroup.Control />
            <RatingGroup.HiddenInput />
          </RatingGroup.Root>
        ))}
      </ExampleRow>
      <ExampleRow label="Half stars">
        <RatingGroup.Root count={5} defaultValue={3.5} allowHalf aria-label="Rating (half stars)">
          <RatingGroup.Control />
          <RatingGroup.HiddenInput />
        </RatingGroup.Root>
      </ExampleRow>
      <ExampleRow label="States">
        <Stack gap="1">
          <Text textStyle="sm" color="fg.subtle">
            Read only
          </Text>
          <RatingGroup.Root count={5} defaultValue={4} readOnly aria-label="Rating (read only)">
            <RatingGroup.Control />
            <RatingGroup.HiddenInput />
          </RatingGroup.Root>
        </Stack>
        <Stack gap="1">
          <Text textStyle="sm" color="fg.subtle">
            Disabled
          </Text>
          <RatingGroup.Root count={5} defaultValue={2} disabled aria-label="Rating (disabled)">
            <RatingGroup.Control />
            <RatingGroup.HiddenInput />
          </RatingGroup.Root>
        </Stack>
      </ExampleRow>
    </Stack>
  )
}
