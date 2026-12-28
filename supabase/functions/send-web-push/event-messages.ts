import type { Facts, PushEvent, PushPerson } from './facts.ts'
import type { Message } from './message.ts'

type Told = Omit<Message, 'key' | 'from'>

export const formatRupiah = (amount: number) =>
  `Rp${String(Math.round(amount)).replace(/\B(?=(\d{3})+$)/g, '.')}`

const withAmount = (title: string, amount: string) =>
  amount ? `${title} ${amount}` : title

export const capitalize = (name: string) => name.charAt(0).toUpperCase() + name.slice(1)

const nameOf = ({ actorName }: PushEvent) => capitalize(actorName ?? 'DW')

function tellTransaction(event: PushEvent, amount: string, large: number | null) {
  const isIncome = event.direction === 'in'
  const isLarge = large !== null && (event.amount ?? 0) >= large
  if (!isIncome && !isLarge) return null
  return {
    switch: 'money',
    who: 'joji',
    title: withAmount(isIncome ? 'Uang masuk' : 'Uang keluar', amount),
    body: event.title ?? '',
    url: '/money',
  } satisfies Told
}

const REVIEW_TITLES: Record<string, string> = {
  possible_double: 'Ini udah kecatat belum?',
  possible_transfer: 'Ini pindah uang sendiri?',
}

function tellReview({ ref, reason = '', title }: PushEvent, amount: string): Told {
  return {
    switch: 'review',
    who: 'joji',
    title: REVIEW_TITLES[reason] ?? 'Yang ini masuk ke mana?',
    body: [title, amount].filter(Boolean).join(', '),
    url: `/money/question?entry=${ref}`,
    isQuestion: true,
  }
}

function tellAsking(event: PushEvent, amount: string): Told {
  const { ref } = event
  return {
    switch: 'purchases',
    who: 'joji',
    title: `${nameOf(event)} mau beli ${event.title}`,
    body: amount ? `${amount}. Setuju nggak?` : 'Setuju nggak?',
    url: `/money/question?purchase=${ref}`,
    isQuestion: true,
    answers: [
      { label: 'Setuju', kind: 'purchase', ref, answer: 'yes' },
      { label: 'Belum dulu', kind: 'purchase', ref, answer: 'no' },
    ],
  }
}

function tellAnswer(event: PushEvent, isAgreed: boolean): Told {
  return {
    switch: 'purchases',
    who: 'joji',
    title: isAgreed ? `${event.title} disetujui` : `${event.title} jangan dulu`,
    body: `${nameOf(event)} ${isAgreed ? 'bilang boleh' : 'belum setuju'}.`,
    url: '/money/ask',
  }
}

function tell(event: PushEvent, amount: string, facts: Facts): Told | null {
  switch (event.kind) {
    case 'transaction':
      return tellTransaction(event, amount, facts.largeAmount)
    case 'review':
      return tellReview(event, amount)
    case 'purchase_asking':
      return tellAsking(event, amount)
    case 'purchase_agreed':
      return tellAnswer(event, true)
    case 'purchase_declined':
      return tellAnswer(event, false)
    default:
      return null
  }
}

export function planEvents(person: PushPerson, facts: Facts): Message[] {
  return facts.events
    .filter(({ actor }) => actor !== person.id)
    .flatMap((event) => {
      const isHidden = person.hidesAmounts || event.amount === undefined
      const told = tell(event, isHidden ? '' : formatRupiah(event.amount ?? 0), facts)
      return told
        ? [
            {
              ...told,
              isLasting: true,
              key: `event:${event.id}`,
              from: new Date(event.at),
            },
          ]
        : []
    })
}
