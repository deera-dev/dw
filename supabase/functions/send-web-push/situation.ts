import type { Database } from './database.ts'
import type { Facts, Occurrence } from './facts.ts'
import { type HomeFacts, planHome } from './home-messages.ts'
import { type MailFacts, planMail } from './mail-messages.ts'
import type { PersonalFacts } from './personal-facts.ts'
import { planPersonal } from './personal-messages.ts'
import type { Situation } from './plan.ts'
import { searchWindow } from './reminder-messages.ts'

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

export async function readSituation(database: Database, now: Date): Promise<Situation> {
  const { from, to } = searchWindow(now)
  const [facts, occurrences, mail, personal, home] = await Promise.all([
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
    askLater<HomeFacts>(database, 'automation_report', now),
  ])
  return {
    now,
    facts,
    occurrences,
    mailBills: mail?.bills ?? [],
    additions: [
      ...(mail ? [planMail(now, mail)] : []),
      ...(home ? [planHome(now, home)] : []),
      ...(personal ? [planPersonal(now, personal, occurrences)] : []),
    ],
  }
}
