import type { EventKind, PushEvent, PushPerson } from './facts.ts'
import type { Message, Switch } from './message.ts'

type Told = Pick<Message, 'title' | 'body' | 'url'>
type Teller = {
  switch: Switch
  who: Message['who']
  tell: (event: PushEvent, amount: string) => Told
}

const withAmount = (title: string, amount: string) =>
  amount ? `${title} ${amount}` : title
const nameOf = ({ actorName }: PushEvent) => {
  const name = actorName ?? 'DW'
  return name.charAt(0).toUpperCase() + name.slice(1)
}

const TELLERS: Record<EventKind, Teller> = {
  transaction: {
    switch: 'money',
    who: 'joji',
    tell: ({ direction, title }, amount) => ({
      title: withAmount(direction === 'in' ? 'Uang masuk' : 'Uang keluar', amount),
      body: title ?? '',
      url: '/money',
    }),
  },
  transfer: {
    switch: 'money',
    who: 'joji',
    tell: ({ title }, amount) => ({
      title: withAmount('Pindah uang', amount),
      body: title ?? '',
      url: '/money',
    }),
  },
  review: {
    switch: 'review',
    who: 'joji',
    tell: ({ title }, amount) => ({
      title: 'Yang ini masuk ke mana?',
      body: [title, amount].filter(Boolean).join(', '),
      url: '/money/review',
    }),
  },
  purchase_asking: {
    switch: 'purchases',
    who: 'joji',
    tell: (event, amount) => ({
      title: `${nameOf(event)} mau beli ${event.title}`,
      body: amount ? `${amount}. Setuju nggak?` : 'Setuju nggak?',
      url: '/money/ask',
    }),
  },
  purchase_agreed: {
    switch: 'purchases',
    who: 'joji',
    tell: (event) => ({
      title: `${event.title} disetujui`,
      body: `${nameOf(event)} bilang boleh.`,
      url: '/money/ask',
    }),
  },
  purchase_declined: {
    switch: 'purchases',
    who: 'joji',
    tell: (event) => ({
      title: `${event.title} jangan dulu`,
      body: `${nameOf(event)} belum setuju.`,
      url: '/money/ask',
    }),
  },
  shopping: {
    switch: 'shopping',
    who: 'jejen',
    tell: ({ title }) => ({
      title: 'Belanjaan nambah',
      body: title ?? '',
      url: '/meals/shopping',
    }),
  },
  shopping_done: {
    switch: 'shopping',
    who: 'jejen',
    tell: () => ({
      title: 'Belanjaan beres',
      body: 'Semua di daftar udah dibeli.',
      url: '/meals/shopping',
    }),
  },
  meal: {
    switch: 'menu',
    who: 'jejen',
    tell: ({ title }) => ({ title: 'Menu nambah', body: title ?? '', url: '/meals' }),
  },
  reminder: {
    switch: 'shared',
    who: 'jejen',
    tell: ({ title }) => ({
      title: 'Pengingat baru',
      body: title ?? '',
      url: '/calendar/reminders',
    }),
  },
  trip: {
    switch: 'shared',
    who: 'jejen',
    tell: ({ title }) => ({
      title: 'Rencana jalan baru',
      body: title ?? '',
      url: '/travel',
    }),
  },
  note: {
    switch: 'shared',
    who: 'jejen',
    tell: (event) => ({
      title: `Ada catatan dari ${nameOf(event)}`,
      body: '',
      url: '/notes',
    }),
  },
}

const formatRupiah = (amount: number) =>
  `Rp${String(Math.round(amount)).replace(/\B(?=(\d{3})+$)/g, '.')}`

export function planEvents(person: PushPerson, events: PushEvent[]): Message[] {
  return events
    .filter(({ kind, actor }) => kind in TELLERS && actor !== person.id)
    .map((event) => {
      const { switch: name, who, tell } = TELLERS[event.kind]
      const isHidden = person.hidesAmounts || event.amount === undefined
      return {
        key: `event:${event.id}`,
        switch: name,
        who,
        from: new Date(event.at),
        ...tell(event, isHidden ? '' : formatRupiah(event.amount ?? 0)),
      }
    })
}
