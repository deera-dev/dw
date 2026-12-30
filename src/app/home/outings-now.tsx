import { comingOutings } from '@/features/reminders/outing'
import { OutingRow } from '@/features/reminders/outing-row'
import { useOccurrences, useReminders } from '@/features/reminders/use-reminders'
import { addDays, toDateKey, toIso } from '@/shared/local-date'
import { messages } from '@/shared/messages'
import { SectionTitle } from '@/shared/ui/section-title'

const TOMORROW_FROM = 17
const text = messages.calendar.outing

export function OutingsNow({ now }: { now: Date }) {
  const today = toDateKey(now)
  const tomorrow = addDays(today, 1)
  const { data: reminders = [] } = useReminders()
  const { data: occurrences = [] } = useOccurrences(
    toIso(today),
    toIso(addDays(today, 2)),
  )
  const outings = comingOutings(occurrences, reminders, now)
  const isOn = (day: string) =>
    outings.filter(({ startsAt }) => toDateKey(new Date(startsAt)) === day)
  const days = [
    { title: text.today, rows: isOn(today) },
    { title: text.tomorrow, rows: now.getHours() >= TOMORROW_FROM ? isOn(tomorrow) : [] },
  ].filter(({ rows }) => rows.length > 0)
  return days.map(({ title, rows }) => (
    <section key={title} aria-label={title} className="pb-3">
      <div className="px-gutter">
        <SectionTitle title={title} />
      </div>
      <ul>
        {rows.map((outing) => (
          <OutingRow key={outing.key} outing={outing} />
        ))}
      </ul>
    </section>
  ))
}
