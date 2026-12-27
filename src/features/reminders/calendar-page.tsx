import { useNavigate, useSearch } from '@tanstack/react-router'
import { formatDay, formatMonth, formatTime } from '@/shared/format'
import { addDays, addMonths, toDateKey, toIso } from '@/shared/local-date'
import { messages } from '@/shared/messages'
import { Button } from '@/shared/ui/button'
import { ListRow } from '@/shared/ui/list-row'
import { LoadError } from '@/shared/ui/load-error'
import { PageAction } from '@/shared/ui/page-action'
import { PeriodNav } from '@/shared/ui/period-nav'
import { useOverlay } from '@/shared/use-overlay'
import { MonthGrid } from './month-grid'
import { NEW_REMINDER, ReminderSheet } from './reminder-sheet'
import { useOccurrences } from './use-reminders'

const DAYS_AHEAD = 7

export function CalendarPage() {
  const navigate = useNavigate()
  const { open } = useOverlay()
  const today = toDateKey(new Date())
  const { date = today } = useSearch({ from: '/calendar/calendar' })
  const month = date.slice(0, 7)
  const { data: occurrences, isError } = useOccurrences(
    toIso(`${month}-01`),
    toIso(addDays(`${addMonths(month, 1)}-01`, DAYS_AHEAD + 1)),
  )
  const occurrencesOn = (day: string) =>
    occurrences?.filter(({ occurs_at: time }) => toDateKey(new Date(time)) === day) ?? []
  const daysAhead = Array.from({ length: DAYS_AHEAD }, (_, index) =>
    addDays(date, index + 1),
  ).filter((day) => occurrencesOn(day).length > 0)

  function goTo(next: string) {
    navigate({ to: '/calendar', search: { date: next }, replace: true })
  }

  function moveMonth(step: number) {
    const next = addMonths(month, step)
    goTo(today.startsWith(next) ? today : `${next}-01`)
  }

  return (
    <>
      <PeriodNav
        label={formatMonth(month)}
        previous={messages.calendar.previousMonth}
        next={messages.calendar.nextMonth}
        onMove={moveMonth}
      />
      <div className="panel mt-3 px-2 py-2">
        <MonthGrid
          month={month}
          selected={date}
          today={today}
          countOn={(day) => occurrencesOn(day).length}
          onSelect={goTo}
        />
      </div>
      {isError ? (
        <div className="px-gutter">
          <LoadError />
        </div>
      ) : null}
      {[date, ...daysAhead].map((day) => (
        <section key={day}>
          <h3 className="px-gutter pt-6 pb-2 font-bold text-muted">
            {formatDay(day, today)}
          </h3>
          <ul>
            {occurrencesOn(day).map((occurrence) => (
              <ListRow
                key={`${occurrence.reminder_id}-${occurrence.occurs_at}`}
                title={occurrence.title}
                value={formatTime(occurrence.occurs_at)}
                onOpen={() => open(occurrence.reminder_id)}
              />
            ))}
          </ul>
          {occurrences && occurrencesOn(day).length === 0 ? (
            <p className="px-gutter py-2 text-muted">{messages.calendar.nothing}</p>
          ) : null}
        </section>
      ))}
      <PageAction>
        <Button onClick={() => open(NEW_REMINDER)}>{messages.actions.addReminder}</Button>
      </PageAction>
      <ReminderSheet {...(date > today ? { date } : {})} />
    </>
  )
}
