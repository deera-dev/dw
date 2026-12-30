import { afterEach, expect, test, vi } from 'vitest'
import type { Database } from './database.ts'
import { full, occurrences, person } from './letter-sample.ts'
import { planFor } from './plan.ts'
import { readSituation } from './situation.ts'

const morning = new Date('2026-03-10T07:05:00+07:00')
const areaOnly = { errands: [], facts: [], outings: [], trips: [], area: null }

function databaseWith(more: Record<string, unknown>): Database {
  const answers: Record<string, unknown> = {
    facts: full,
    reminders: occurrences,
    ...more,
  }
  return {
    ask: async ({ step }: { step: string }) => {
      if (!(step in answers)) throw new Error('missing')
      return answers[step]
    },
  } as Database
}

async function morningWith(more: Record<string, unknown>) {
  const plan = planFor(person, await readSituation(databaseWith(more), morning))
  return plan.find(({ key }) => key.startsWith('summary:'))?.body.split('\n')
}

afterEach(() => vi.unstubAllGlobals())

test('the letter stands without the other parts', async () => {
  expect((await morningWith({}))?.[0]).toBe('Jadwal: 08.00 Vitamin, 17.00 Senam')
})

test('a part that answers oddly is left out, and the rest is still said', async () => {
  const lines = await morningWith({
    mail_facts: {},
    personal_facts: { errands: 'odd' },
    automation_report: { staples: { added: ['Galon'], ask: null }, order: null },
  })
  expect(lines?.[0]).toBe('Jadwal: 08.00 Vitamin, 17.00 Senam')
  expect(lines).toContain('Mau habis, udah masuk daftar belanja: Galon')
})

test.each([
  ['a refusal', () => Promise.reject(new Error('offline'))],
  ['an error page', async () => new Response('busy', { status: 503 })],
  ['no forecast', async () => Response.json({})],
  [
    'words for hours',
    async () =>
      Response.json({
        hourly: { time: ['x'], precipitation_probability: [90], precipitation: [9] },
      }),
  ],
])('%s from the weather service leaves the letter as it was', async (_name, answer) => {
  vi.stubGlobal('fetch', vi.fn(answer))
  const lines = await morningWith({ personal_facts: areaOnly })
  expect(fetch).toHaveBeenCalled()
  expect(lines?.[0]).toBe('Jadwal: 08.00 Vitamin, 17.00 Senam')
  expect(lines?.join()).not.toContain('hujan')
})
