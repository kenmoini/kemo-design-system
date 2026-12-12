'use client'
import {
  Accordion,
  Button,
  Combobox,
  createListCollection,
  DatePicker,
  IconButton,
  Input,
  parseDate,
  Portal,
  Switch,
  Text,
  ToggleGroup,
} from '@kenmoini/ui'
import { CalendarIcon } from 'lucide-react'
import { useId, useMemo, useState } from 'react'
import { Grid, Stack } from '../../../styled-system/jsx'
import { DatePickerCalendar } from '@/components/date-picker-calendar'
import { channelOptions, eventGroups, SETTINGS_TODAY, timeZones } from '@/lib/mock-settings'
import { notify } from '@/lib/notify'
import {
  formatDay,
  type NotificationsPatch,
  notificationsOutcome,
  pickedDay,
} from '@/lib/settings-reducer'
import { SettingsCard, useSettings } from './settings-shell'

const today = parseDate(SETTINGS_TODAY)
const firstGroupOpen = eventGroups.slice(0, 1).map((group) => group.id)

/** A time zone from the list; typing narrows the list. */
function TimeZoneField({
  value,
  onChange,
}: Readonly<{ value: string; onChange: (zone: string) => void }>) {
  // What the field shows, and the words narrowing the list (only typing narrows it).
  const [text, setText] = useState(value)
  const [query, setQuery] = useState('')
  const collection = useMemo(() => {
    const words = query.trim().toLowerCase()
    return createListCollection({
      items: timeZones
        .filter((zone) => zone.toLowerCase().includes(words))
        .map((zone) => ({ label: zone, value: zone })),
    })
  }, [query])
  return (
    <Combobox.Root
      collection={collection}
      value={[value]}
      inputValue={text}
      onValueChange={(details) => {
        const zone = details.value[0]
        if (zone && zone !== value) onChange(zone)
      }}
      onInputValueChange={(details) => {
        setText(details.inputValue)
        setQuery(details.reason === 'input-change' ? details.inputValue : '')
      }}
      positioning={{ sameWidth: true }}
      width="full"
    >
      <Combobox.Label>Time zone</Combobox.Label>
      <Combobox.Control>
        <Combobox.Input
          placeholder="Search time zones"
          // Words typed but not chosen go when the field is left: it shows the saved zone again.
          onBlur={() => {
            setText(value)
            setQuery('')
          }}
        />
        <Combobox.IndicatorGroup>
          <Combobox.Trigger aria-label="Show time zones" />
        </Combobox.IndicatorGroup>
      </Combobox.Control>
      <Portal>
        <Combobox.Positioner>
          <Combobox.Content>
            <Combobox.Empty>No time zone matches</Combobox.Empty>
            <Combobox.List>
              {collection.items.map((item) => (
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

/** One day from the demo's today on; the calendar offers no earlier day. */
function PauseUntilField({
  value,
  onChange,
}: Readonly<{ value: string; onChange: (day: string) => void }>) {
  const picked = useMemo(() => [parseDate(value)], [value])
  const hintId = useId()
  return (
    <Stack gap="1.5">
      <DatePicker.Root
        value={picked}
        min={today}
        onValueChange={(details) => {
          const day = details.value[0]
          if (day && pickedDay(day) !== value) onChange(pickedDay(day))
        }}
        width="full"
      >
        <DatePicker.Label>Pause until</DatePicker.Label>
        <DatePicker.Control>
          <DatePicker.Context>
            {(api) => (
              <DatePicker.Input asChild>
                <Input
                  aria-describedby={hintId}
                  // Emptying the field clears nothing (the pause keeps its day), so leaving it
                  // shows that day again. Ark owns the input's text, so React state cannot restore
                  // it: the handler writes the input's value directly.
                  onBlur={(event) => {
                    const input = event.currentTarget
                    if (!input.value) input.value = api.valueAsString[0] ?? ''
                  }}
                />
              </DatePicker.Input>
            )}
          </DatePicker.Context>
          <DatePicker.Trigger asChild>
            <IconButton variant="outline" aria-label="Open calendar for Pause until">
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
      <Text id={hintId} textStyle="xs" color="fg.muted">
        Alerts wait until the end of this day.
      </Text>
    </Stack>
  )
}

/**
 * The Notifications tab: where and when alerts reach you, then which events send them. Every
 * control saves as it changes, with a toast naming the change.
 */
export function NotificationsTab() {
  const { state, dispatch } = useSettings()
  const notifications = state.notifications
  const channelsLabelId = useId()

  // The toast and the reducer decide from the same change.
  const change = (patch: NotificationsPatch, saved: string) => {
    const outcome = notificationsOutcome(notifications, patch)
    dispatch({ type: 'notifications/set', patch })
    notify(
      outcome.ok
        ? { title: saved, type: 'success' }
        : { title: 'Not saved', description: outcome.error, type: 'error' },
    )
  }

  return (
    <Stack gap="6">
      <SettingsCard title="Delivery" description="Where and when alerts reach you">
        <Grid columns={{ base: 1, sm: 2 }} gap="5" alignItems="start">
          <Stack gap="1.5">
            <Text id={channelsLabelId} textStyle="label">
              Channels
            </Text>
            <ToggleGroup.Root
              multiple
              variant="outline"
              display="inline-flex"
              alignSelf="flex-start"
              value={notifications.channels}
              onValueChange={(details) => {
                const flipped = channelOptions.find(
                  (option) =>
                    notifications.channels.includes(option.value) !==
                    details.value.includes(option.value),
                )
                if (!flipped) return
                const on = details.value.includes(flipped.value)
                const channels = channelOptions
                  .filter((option) => details.value.includes(option.value))
                  .map((option) => option.value)
                change({ channels }, `${flipped.label} ${on ? 'on' : 'off'}`)
              }}
              aria-labelledby={channelsLabelId}
            >
              {channelOptions.map((option) => (
                <ToggleGroup.Item key={option.value} value={option.value} asChild>
                  <Button variant="plain" size="sm">
                    {option.label}
                  </Button>
                </ToggleGroup.Item>
              ))}
            </ToggleGroup.Root>
          </Stack>
          <TimeZoneField
            value={notifications.timeZone}
            onChange={(timeZone) => change({ timeZone }, `Time zone set to ${timeZone}`)}
          />
          <PauseUntilField
            value={notifications.pauseUntil}
            onChange={(pauseUntil) =>
              change({ pauseUntil }, `Paused until ${formatDay(pauseUntil)}`)
            }
          />
        </Grid>
      </SettingsCard>
      {/* Boxed like the card above it, as the mockup draws it. */}
      <Accordion.Root
        defaultValue={firstGroupOpen}
        collapsible
        maxW="34rem"
        bg="gray.surface.bg"
        borderWidth="1px"
        borderRadius="l3"
        px="6"
      >
        {eventGroups.map((group) => (
          <Accordion.Item key={group.id} value={group.id} _last={{ borderBottomWidth: '0' }}>
            <Accordion.ItemTrigger>
              {group.label}
              <Accordion.ItemIndicator />
            </Accordion.ItemTrigger>
            <Accordion.ItemContent>
              <Accordion.ItemBody>
                <Stack role="group" aria-label={group.label} gap="4">
                  {group.events.map((event) => (
                    <Switch.Root
                      key={event.id}
                      checked={notifications.events[event.id] ?? false}
                      onCheckedChange={(details) =>
                        change(
                          { events: { [event.id]: details.checked } },
                          `${event.label} ${details.checked ? 'on' : 'off'}`,
                        )
                      }
                      display="flex"
                      justifyContent="space-between"
                      gap="4"
                      width="full"
                    >
                      <Switch.Label fontWeight="normal">{event.label}</Switch.Label>
                      <Switch.Control />
                      {/* Ark's input is a plain checkbox; it acts as a switch, so it says so. */}
                      <Switch.HiddenInput role="switch" />
                    </Switch.Root>
                  ))}
                </Stack>
              </Accordion.ItemBody>
            </Accordion.ItemContent>
          </Accordion.Item>
        ))}
      </Accordion.Root>
    </Stack>
  )
}
