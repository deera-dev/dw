import type { Database } from './database.ts'
import { departures, isLeavingSoon } from './departure-messages.ts'
import type { Facts, Occurrence } from './facts.ts'
import { type MailFacts, planMail } from './mail-messages.ts'
import type { PersonalFacts } from './personal-facts.ts'
import { planPersonal } from './personal-messages.ts'
import type { Situation } from './plan.ts'
import { searchWindow } from './reminder-messages.ts'
import { askRain, needsWeather, type RainHour } from './weather.ts'

function askLater<Answer>(database: Database, name: string, now: Date) {
  return database
    .ask<Answer>({
      step: name,
      path: `rpc/${name}`,
      method: 'POST',
      body: { p_now: now.toISOString() },
    })
    .catch(() => null)
}

function rainFor(
  now: Date,
  personal: PersonalFacts | null,
  occurrences: Occurrence[],
): Promise<RainHour[]> {
  const isLeaving =
    personal !== null &&
    departures(personal, occurrences).some((each) => isLeavingSoon(now, each))
  return personal && needsWeather(now, isLeaving)
    ? askRain(now, personal.area).catch(() => [])
    : Promise.resolve([])
}

export async function readSituation(database: Database, now: Date): Promise<Situation> {
  const { from, to } = searchWindow(now)
  const [facts, occurrences, mail, personal] = await Promise.all([
    database.ask<Facts>({
      step: 'facts',
      path: 'rpc/push_facts',
      method: 'POST',
      body: { p_now: now.toISOString() },
    }),
    database.ask<Occurrence[]>({
      step: 'reminders',
      path: 'rpc/f_upcoming_reminders',
      method: 'POST',
      body: { p_from: from, p_to: to },
    }),
    askLater<MailFacts>(database, 'mail_facts', now),
    askLater<PersonalFacts>(database, 'personal_facts', now),
  ])
  const rain = await rainFor(now, personal, occurrences)
  return {
    now,
    facts,
    occurrences,
    mailBills: mail?.bills ?? [],
    additions: [
      ...(mail ? [planMail(now, mail)] : []),
      ...(personal ? [planPersonal(now, personal, occurrences, rain)] : []),
    ],
  }
}
