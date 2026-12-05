'use client'
import {
  Button,
  Card,
  Collapsible,
  ConfirmDialog,
  DatePicker,
  IconButton,
  Input,
  parseDate,
  Portal,
  RadioGroup,
  RatingGroup,
  Switch,
  Text,
} from '@kemo/ui'
import { CalendarIcon, ChevronDownIcon } from 'lucide-react'
import { useId, useMemo, useRef, useState } from 'react'
import { Grid, HStack, Stack } from '../../../styled-system/jsx'
import { DatePickerCalendar } from '@/components/date-picker-calendar'
import {
  type DateRange,
  type Delimiter,
  delimiterOptions,
  exportPresets,
  RATING_MAX,
} from '@/lib/mock-settings'
import { notify, notifyTask } from '@/lib/notify'
import { formatDay, lastDaysRange, pickedDay } from '@/lib/settings-reducer'
import { offOutline, offSolid, SettingsCard, useSettings } from './settings-shell'

type DateValue = NonNullable<DatePicker.RootProps['value']>[number]

/** How long the mock export takes; its toast shows "Preparing export…" meanwhile. */
const EXPORT_MS = 1500

/**
 * The export: a date range (picked, or filled by a preset), advanced options that stay in the
 * card, and Export, which needs both ends of the range. Nothing downloads.
 */
function ExportCard() {
  const { state, dispatch } = useSettings()
  const range = state.data.range
  // Between the first and the second click of a new range, Ark holds one end (or none, after an
  // input is emptied). The picker shows that while the state holds no range, so Export waits.
  const [picking, setPicking] = useState<DateValue[] | null>(null)
  const held = useMemo(() => (range ? [parseDate(range.from), parseDate(range.to)] : []), [range])
  const setRange = (next: DateRange | null) => {
    setPicking(null)
    dispatch({ type: 'data/setRange', range: next })
  }

  const [delimiter, setDelimiter] = useState<Delimiter>('comma')
  const [systemEvents, setSystemEvents] = useState(false)
  const [exporting, setExporting] = useState(false)
  const exportOff = !range || exporting
  const startExport = async () => {
    if (exportOff) return
    setExporting(true)
    try {
      await notifyTask(new Promise<void>((resolve) => setTimeout(resolve, EXPORT_MS)), {
        loading: 'Preparing export…',
        success: 'Export ready',
        error: 'Export failed',
      })
    } finally {
      setExporting(false)
    }
  }
  const hintId = useId()

  return (
    <SettingsCard
      title="Export"
      description="Download your audit trail as CSV"
      footer={
        <Card.Footer pt="4" pb="4" borderTopWidth="1px">
          <Button
            variant="solid"
            aria-disabled={exportOff || undefined}
            aria-describedby={hintId}
            className={exportOff ? offSolid : undefined}
            onClick={startExport}
          >
            Export
          </Button>
        </Card.Footer>
      }
    >
      <Stack gap="2">
        <DatePicker.Root
          selectionMode="range"
          value={picking ?? held}
          onValueChange={(details) => {
            const [from, to] = details.value
            if (from && to) {
              setRange({ from: pickedDay(from), to: pickedDay(to) })
            } else {
              setPicking(details.value)
              if (range) dispatch({ type: 'data/setRange', range: null })
            }
          }}
          width="full"
        >
          <DatePicker.Label>Date range</DatePicker.Label>
          <DatePicker.Control>
            <DatePicker.Input index={0} asChild>
              <Input aria-label="Date range start" minWidth="0" />
            </DatePicker.Input>
            <DatePicker.Input index={1} asChild>
              <Input aria-label="Date range end" minWidth="0" />
            </DatePicker.Input>
            <DatePicker.Trigger asChild>
              <IconButton variant="outline" aria-label="Open calendar for Date range">
                <CalendarIcon />
              </IconButton>
            </DatePicker.Trigger>
          </DatePicker.Control>
          <Portal>
            <DatePicker.Positioner>
              <DatePicker.Content>
                <DatePickerCalendar />
              </DatePicker.Content>
            </DatePicker.Positioner>
          </Portal>
        </DatePicker.Root>
        <HStack gap="2" flexWrap="wrap">
          {exportPresets.map((preset) => (
            <Button
              key={preset.label}
              variant="outline"
              size="sm"
              onClick={() => setRange(lastDaysRange(preset.days))}
            >
              {preset.label}
            </Button>
          ))}
        </HStack>
        <Text id={hintId} textStyle="xs" color="fg.muted">
          {range
            ? `From ${formatDay(range.from)} to ${formatDay(range.to)}, both days included.`
            : 'Pick the first and the last day to export.'}
        </Text>
      </Stack>
      <Collapsible.Root>
        <Collapsible.Trigger asChild>
          <Button variant="plain" size="sm" ms="-2" px="2">
            Advanced options
            <Collapsible.Indicator
              asChild
              transitionProperty="transform"
              transitionDuration="normal"
              _open={{ transform: 'rotate(180deg)' }}
            >
              <ChevronDownIcon />
            </Collapsible.Indicator>
          </Button>
        </Collapsible.Trigger>
        <Collapsible.Content>
          <Stack gap="4" pt="3">
            <RadioGroup.Root
              value={delimiter}
              onValueChange={(details) => {
                const chosen = delimiterOptions.find((option) => option.value === details.value)
                if (chosen) setDelimiter(chosen.value)
              }}
            >
              <RadioGroup.Label>Delimiter</RadioGroup.Label>
              <HStack gap="4" flexWrap="wrap">
                {delimiterOptions.map((option) => (
                  <RadioGroup.Item key={option.value} value={option.value}>
                    <RadioGroup.ItemControl />
                    <RadioGroup.ItemText>{option.label}</RadioGroup.ItemText>
                    <RadioGroup.ItemHiddenInput />
                  </RadioGroup.Item>
                ))}
              </HStack>
            </RadioGroup.Root>
            <Switch.Root
              checked={systemEvents}
              onCheckedChange={(details) => setSystemEvents(details.checked)}
              gap="3"
            >
              <Switch.Control />
              <Switch.Label fontWeight="normal">Include system events</Switch.Label>
              <Switch.HiddenInput role="switch" />
            </Switch.Root>
          </Stack>
        </Collapsible.Content>
      </Collapsible.Root>
    </SettingsCard>
  )
}

/** A five-star rating and Send, which needs at least one star. */
function FeedbackCard() {
  const { state, dispatch } = useSettings()
  const stars = state.data.stars
  const sendOff = stars === 0
  return (
    <SettingsCard title="Feedback" description="How is the console working for you?">
      <HStack justify="space-between" gap="4" flexWrap="wrap">
        <RatingGroup.Root
          count={RATING_MAX}
          value={stars}
          onValueChange={(details) => dispatch({ type: 'data/rate', stars: details.value })}
          translations={{ ratingValueText: (index) => (index === 1 ? '1 star' : `${index} stars`) }}
        >
          {/* Names the stars; the card's description already shows the question. */}
          <RatingGroup.Label hidden>How is the console working for you?</RatingGroup.Label>
          <RatingGroup.Control />
          <RatingGroup.HiddenInput />
        </RatingGroup.Root>
        <Button
          variant="outline"
          aria-disabled={sendOff || undefined}
          className={sendOff ? offOutline : undefined}
          onClick={() => {
            if (!sendOff) notify({ title: 'Thanks for the feedback', type: 'success' })
          }}
        >
          Send
        </Button>
      </HStack>
    </SettingsCard>
  )
}

/** The danger zone: the library's confirm dialog, and nothing is ever deleted. */
function DeleteCard() {
  const [open, setOpen] = useState(false)
  const trigger = useRef<HTMLButtonElement>(null)
  return (
    <SettingsCard
      title="Delete workspace"
      description="Removes every service, deployment and user. This cannot be undone."
    >
      <Button
        ref={trigger}
        variant="outline"
        colorPalette="red"
        alignSelf="flex-end"
        onClick={() => setOpen(true)}
      >
        Delete workspace…
      </Button>
      <ConfirmDialog
        open={open}
        onOpenChange={setOpen}
        title="Delete this workspace?"
        description="Every service, deployment and user in it goes for good."
        confirmLabel="Delete workspace"
        tone="danger"
        finalFocusEl={() => trigger.current}
        onConfirm={() => notify({ title: 'Nothing was deleted. This is a demo.', type: 'info' })}
      />
    </SettingsCard>
  )
}

/** The Data tab: Export on the left from `lg`; Feedback and Delete workspace on the right. */
export function DataTab() {
  return (
    <Grid
      gridTemplateColumns={{ base: 'minmax(0, 1fr)', lg: 'repeat(2, minmax(0, 34rem))' }}
      gap="6"
      alignItems="start"
    >
      <ExportCard />
      <Stack gap="6">
        <FeedbackCard />
        <DeleteCard />
      </Stack>
    </Grid>
  )
}
