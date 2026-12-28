import type { Addition } from './additions.ts'
import { dayNumber, HOUR_MS, writeClock } from './clock.ts'
import { formatRupiah } from './event-messages.ts'
import type { Message } from './message.ts'

const HOURS_BEFORE_VISIT = 2

type Visit = {
  id: string
  kind: 'trip' | 'event' | 'appointment'
  title: string
  startsAt: string | null
  place: string | null
}

export type MailBill = {
  id: string
  name: string
  amount: number | null
  day: string
  isAutomatic: boolean
  isEstimated: boolean
}

export type MailFacts = {
  bills: MailBill[]
  parcels: { underway: number; cash: number; arrivedToday: number }
  questions: number
  visits: Visit[]
}

function planVisit(now: Date, { id, title, startsAt, place }: Visit): Message[] {
  if (!startsAt) return []
  const start = new Date(startsAt)
  const left = start.getTime() - now.getTime()
  if (left <= 0 || left > HOURS_BEFORE_VISIT * HOUR_MS) return []
  const day = dayNumber(start) === dayNumber(now) ? 'Jam' : 'Besok jam'
  return [
    {
      key: `visit:${id}:${start.toISOString()}`,
      switch: 'dates',
      who: 'jejen',
      title: `Sebentar lagi: ${title}`,
      body: [`${day} ${writeClock(start)}`, place].filter(Boolean).join(', '),
      url: '/mail',
      isUrgent: true,
      from: new Date(start.getTime() - HOURS_BEFORE_VISIT * HOUR_MS),
    },
  ]
}

export function planMail(now: Date, mail: MailFacts): Addition {
  const { parcels, questions, visits } = mail
  return {
    messages: () => visits.flatMap((visit) => planVisit(now, visit)),
    lines: ({ hidesAmounts, muted }) => ({
      morning: [
        ...(parcels.cash > 0 && !muted.includes('shopping')
          ? [
              `Paket: siapin ${hidesAmounts ? 'uang tunai' : formatRupiah(parcels.cash)} buat bayar di tempat`,
            ]
          : []),
        ...(questions > 0
          ? [`Dari email: ${questions} yang tanggalnya perlu kamu pilih`]
          : []),
      ],
      evening:
        parcels.arrivedToday > 0 && !muted.includes('shopping')
          ? [`Paket: ${parcels.arrivedToday} sampai hari ini`]
          : [],
    }),
  }
}
