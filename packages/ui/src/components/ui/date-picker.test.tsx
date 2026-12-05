import { parseDate } from '@ark-ui/react/date-picker'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it } from 'vitest'
import { stubLayout } from '../../test/layout'
import * as DatePicker from './date-picker'

beforeEach(() => {
  stubLayout()
})

describe('DatePicker', () => {
  it('shows its date and opens a calendar holding a calendar grid', async () => {
    const user = userEvent.setup()
    render(
      <DatePicker.Root defaultValue={[parseDate('2026-12-05')]}>
        <DatePicker.Label>Start date</DatePicker.Label>
        <DatePicker.Control>
          <DatePicker.Input />
          <DatePicker.Trigger aria-label="Open calendar" />
        </DatePicker.Control>
        <DatePicker.Positioner>
          <DatePicker.Content>
            <DatePicker.View view="day">
              <DatePicker.Context>
                {(api) => (
                  <>
                    <DatePicker.ViewControl>
                      <DatePicker.PrevTrigger aria-label="Previous month" />
                      <DatePicker.ViewTrigger>
                        <DatePicker.RangeText />
                      </DatePicker.ViewTrigger>
                      <DatePicker.NextTrigger aria-label="Next month" />
                    </DatePicker.ViewControl>
                    <DatePicker.Table>
                      <DatePicker.TableHead>
                        <DatePicker.TableRow>
                          {api.weekDays.map((day) => (
                            <DatePicker.TableHeader key={day.short}>
                              {day.narrow}
                            </DatePicker.TableHeader>
                          ))}
                        </DatePicker.TableRow>
                      </DatePicker.TableHead>
                      <DatePicker.TableBody>
                        {api.weeks.map((week, id) => (
                          <DatePicker.TableRow key={id}>
                            {week.map((day) => (
                              <DatePicker.TableCell key={day.toString()} value={day}>
                                <DatePicker.TableCellTrigger>{day.day}</DatePicker.TableCellTrigger>
                              </DatePicker.TableCell>
                            ))}
                          </DatePicker.TableRow>
                        ))}
                      </DatePicker.TableBody>
                    </DatePicker.Table>
                  </>
                )}
              </DatePicker.Context>
            </DatePicker.View>
          </DatePicker.Content>
        </DatePicker.Positioner>
      </DatePicker.Root>,
    )
    expect(screen.getByRole('textbox')).toHaveValue('12/05/2026')
    expect(screen.queryByRole('application', { name: 'calendar' })).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Open calendar' }))
    const calendar = await screen.findByRole('application', { name: 'calendar' })
    await waitFor(() => expect(calendar).toBeVisible())
    expect(screen.getByRole('grid')).toBeInTheDocument()
    expect(screen.getByText('December 2026')).toBeInTheDocument()
  })
})
