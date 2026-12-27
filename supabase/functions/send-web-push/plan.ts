import { isQuiet } from './clock.ts'
import { planEvents } from './event-messages.ts'
import type { Facts, Occurrence, PushPerson } from './facts.ts'
import type { Message } from './message.ts'
import { planExact } from './reminder-messages.ts'
import { planTimed } from './timed-messages.ts'

function wants(person: PushPerson, name: Message['switch']): boolean {
  if (name === 'exactReminders' || name === 'summary') return person[name]
  return !person.muted.includes(name)
}

export function planFor(
  now: Date,
  person: PushPerson,
  facts: Facts,
  occurrences: Occurrence[],
): Message[] {
  const exact = planExact(now, occurrences)
  const rest = isQuiet(now, person.quietFrom, person.quietTo)
    ? []
    : [...planEvents(person, facts.events), ...planTimed(now, person, facts, occurrences)]
  return [...exact, ...rest].filter((message) => wants(person, message.switch))
}
