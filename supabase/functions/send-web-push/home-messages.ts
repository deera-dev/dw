import type { Addition } from './additions.ts'
import { HOUR_MS } from './clock.ts'
import { formatRupiah } from './event-messages.ts'
import type { PushPerson } from './facts.ts'
import { line } from './letter-lines.ts'
import type { Message } from './message.ts'

const ASKED_FOR_MS = 1.5 * HOUR_MS

type OrderIdea = { name: string; kind: string; price: number | null }

export type HomeFacts = {
  staples: { added: string[]; ask: string | null }
  order: {
    date: string
    meal: string
    askAt: string
    isChosen: boolean
    ideas: OrderIdea[]
  }
}

function describeIdea({ name, price }: OrderIdea, { hidesAmounts }: PushPerson): string {
  return price === null || hidesAmounts ? name : `${name}, sekitar ${formatRupiah(price)}`
}

function planOrder(
  now: Date,
  person: PushPerson,
  { date, meal, askAt, isChosen, ideas }: HomeFacts['order'],
): Message[] {
  const from = new Date(`${date}T${askAt}:00+07:00`)
  const lateness = now.getTime() - from.getTime()
  if (isChosen || ideas.length === 0 || lateness < 0 || lateness >= ASKED_FOR_MS) {
    return []
  }
  return [
    {
      key: `order:${date}:${meal}`,
      switch: 'menu',
      who: 'jejen',
      title: `Mau order apa buat makan ${meal}?`,
      body: ideas.map((idea) => describeIdea(idea, person)).join('\n'),
      url: '/meals',
      isUrgent: true,
      from,
    },
  ]
}

export function planHome(now: Date, { staples, order }: HomeFacts): Addition {
  return {
    messages: (person) => planOrder(now, person, order),
    lines: ({ muted }) =>
      muted.includes('shopping')
        ? { morning: [], evening: [] }
        : {
            morning: line('Mau habis, udah masuk daftar belanja', staples.added),
            evening: staples.ask ? [`${staples.ask} masih ada? Jawab di Beranda`] : [],
          },
  }
}
