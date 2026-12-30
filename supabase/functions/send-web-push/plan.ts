import { type Addition, joinLines } from './additions.ts'
import { daysUntil, isQuiet } from './clock.ts'
import { planEvents } from './event-messages.ts'
import type { Facts, Occurrence, PushPerson } from './facts.ts'
import type { MailBill } from './mail-messages.ts'
import type { Message } from './message.ts'
import { planExact } from './reminder-messages.ts'
import { planTimed } from './timed-messages.ts'

export type Situation = {
  now: Date
  facts: Facts
  occurrences: Occurrence[]
  mailBills?: MailBill[]
  additions?: Addition[]
}

function wants(person: PushPerson, name: Message['switch']): boolean {
  if (name === 'exactReminders' || name === 'summary') return person[name]
  return !person.muted.includes(name)
}

function isAskedAsBill({ now, facts }: Situation, { category, title }: Occurrence) {
  return (
    category === 'tagihan' &&
    facts.pockets.some(({ kind, name, spent, dueOn }) => {
      const [word = ''] = name.toLowerCase().split(' ')
      const isDue = kind === 'bill' && spent === 0 && dueOn && daysUntil(dueOn, now) === 0
      return isDue && title.toLowerCase().includes(word)
    })
  )
}

export function planFor(person: PushPerson, situation: Situation): Message[] {
  const { now, facts, occurrences, mailBills = [], additions = [] } = situation
  const asksBills = wants(person, 'bills')
  const added = additions.flatMap(({ messages }) => messages(person))
  const isExact = (message: Message) => message.switch === 'exactReminders'
  const exact = [
    ...planExact(
      now,
      occurrences.filter((each) => !asksBills || !isAskedAsBill(situation, each)),
    ),
    ...added.filter(isExact),
  ]
  const rest = isQuiet(now, person.quietFrom, person.quietTo)
    ? []
    : [
        ...planEvents(person, facts),
        ...planTimed({
          now,
          person,
          facts,
          occurrences,
          mailBills,
          more: joinLines(additions, person),
        }),
        ...added.filter((message) => !isExact(message)),
      ]
  return [...exact, ...rest].filter((message) => wants(person, message.switch))
}
