'use client'

import { Button, DatePicker, IconButton } from '@kenmoini/ui'
import { ChevronLeftIcon, ChevronRightIcon } from 'lucide-react'

type View = 'day' | 'month' | 'year'

/**
 * The header arrows are named for what they move: a month in the day view, a year in the month
 * view, a run of years in the year view.
 */
const stepLabels = {
  day: { previous: 'Previous month', next: 'Next month' },
  month: { previous: 'Previous year', next: 'Next year' },
  year: { previous: 'Previous years', next: 'Next years' },
} as const

/** The solid look of the chosen day, month or year; the in-range days in between use the recipe's. */
const selectedLook = {
  bg: 'colorPalette.solid.bg',
  color: 'colorPalette.solid.fg',
  _hover: { bg: 'colorPalette.solid.bg.hover' },
} as const

function CalendarView({ view }: Readonly<{ view: View }>) {
  return (
    <DatePicker.View view={view}>
      <DatePicker.Context>
        {(api) => (
          <>
            <DatePicker.ViewControl>
              <DatePicker.PrevTrigger asChild>
                <IconButton variant="plain" size="sm" aria-label={stepLabels[view].previous}>
                  <ChevronLeftIcon />
                </IconButton>
              </DatePicker.PrevTrigger>
              <DatePicker.ViewTrigger asChild>
                <Button variant="plain" size="sm">
                  <DatePicker.RangeText />
                </Button>
              </DatePicker.ViewTrigger>
              <DatePicker.NextTrigger asChild>
                <IconButton variant="plain" size="sm" aria-label={stepLabels[view].next}>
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
                          <DatePicker.TableCellTrigger asChild>
                            <IconButton
                              variant="plain"
                              size="sm"
                              _selected={selectedLook}
                              css={{ '&[data-outside-range]': { color: 'fg.subtle' } }}
                            >
                              {day.day}
                            </IconButton>
                          </DatePicker.TableCellTrigger>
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
                          <DatePicker.TableCellTrigger asChild>
                            <Button variant="plain" size="sm" _selected={selectedLook}>
                              {cell.label}
                            </Button>
                          </DatePicker.TableCellTrigger>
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

/**
 * The body of a date picker's calendar: the day, month and year views with their headers and
 * tables, every control composed onto the library's `IconButton` and `Button` (Park leaves those
 * slots unstyled). Render it inside a `DatePicker.Root`'s `DatePicker.Content`.
 */
export function DatePickerCalendar() {
  return (
    <>
      <CalendarView view="day" />
      <CalendarView view="month" />
      <CalendarView view="year" />
    </>
  )
}
