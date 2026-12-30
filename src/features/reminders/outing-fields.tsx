import { messages } from '@/shared/messages'
import { knownPlaces, TRAVEL_CHOICES, travelTo, usualThings } from '@/shared/outing'
import { Choices } from '@/shared/ui/choices'
import { Field } from '@/shared/ui/field'
import { QuickPicks } from '@/shared/ui/quick-picks'
import type { Reminder, ReminderValues } from './reminder-values'

const MOST_PLACES = 4
const text = messages.calendar.outing

type OutingFieldsProps = {
  values: ReminderValues
  reminders: Reminder[]
  onChange: (patch: Partial<ReminderValues>) => void
}

export function OutingFields({ values, reminders, onChange }: OutingFieldsProps) {
  const { title, place, travel, bring } = values
  const things = usualThings(title, place || null)
  const minutes = [...new Set([...TRAVEL_CHOICES, ...(travel ? [travel] : [])])]

  function goTo(next: string) {
    onChange({ place: next, travel: travelTo(next, reminders) ?? travel })
  }

  return (
    <>
      <Field
        label={text.place}
        autoComplete="off"
        maxLength={80}
        value={place}
        onChange={({ target }) => goTo(target.value)}
      />
      <QuickPicks
        label={text.usualPlaces}
        options={place ? [] : knownPlaces(reminders).slice(0, MOST_PLACES)}
        onPick={goTo}
      />
      {place.trim() ? (
        <Choices
          label={text.travel}
          options={minutes.map((count) => ({
            value: String(count),
            label: text.minutes(count),
          }))}
          value={travel ? String(travel) : null}
          onChange={(count) => onChange({ travel: Number(count) })}
        />
      ) : null}
      <Field
        label={text.bring}
        autoComplete="off"
        value={bring}
        onChange={({ target }) => onChange({ bring: target.value })}
      />
      <QuickPicks
        label={text.usualThings}
        options={bring || things.length === 0 ? [] : [things.join(', ')]}
        onPick={(picked) => onChange({ bring: picked })}
      />
    </>
  )
}
