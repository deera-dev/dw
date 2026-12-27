import { dateKey } from './sample-time'

const firstOfMonth = (ahead: number) => {
  const [year = 0, month = 1] = dateKey(0).split('-').map(Number)
  return new Date(Date.UTC(year, month - 1 + ahead, 1, 12)).toISOString().slice(0, 10)
}

const source = (pocketId: string | null, name: string | null, left: number) => ({
  pocketId,
  name,
  left,
  reachesOn: null,
  reachesOnAfter: null,
})

export const purchaseAdvice = {
  verdict: 'wait',
  reason: null,
  price: 480_000,
  pocketId: 'treats',
  pocketName: 'Jajan',
  pocketKind: 'spending',
  unassigned: 300_000,
  over: 0,
  left: 230_000,
  held: [],
  room: 230_000,
  endsOn: dateKey(-9),
  recordDays: 105,
  readyOn: firstOfMonth(1),
  leftAfterReady: 520_000,
  monthlySpare: 300_000,
  savedOn: null,
  needsAgreement: false,
  sources: [
    source(null, null, 50_000),
    source('fuel', 'Bensin', 60_000),
    {
      ...source('trip', 'Liburan', 2_750_000),
      reachesOn: firstOfMonth(3),
      reachesOnAfter: firstOfMonth(4),
    },
  ],
}

export const moneyTodo = [
  {
    type: 'bill',
    pocketId: 'internet',
    name: 'Internet',
    amount: 375_000,
    category: 'Internet',
    dueOn: dateKey(-1),
    hasMoney: true,
  },
  {
    type: 'asking',
    purchaseId: '00000000-0000-4000-8000-0000000000c1',
    name: 'Kursi makan contoh',
    amount: 1_850_000,
    category: 'Perabot',
  },
  { type: 'over', pocketId: 'treats', name: 'Jajan', amount: 60_000 },
  {
    type: 'hold',
    pocketId: 'food',
    name: 'Makan dan belanja',
    amount: 180_000,
    endsOn: dateKey(-9),
    perDay: 49_000,
    category: 'Makan di luar',
    usualTimes: 5,
    allowedTimes: 2,
  },
]

export const purchases = [
  {
    id: '00000000-0000-4000-8000-0000000000c2',
    name: 'Sepatu contoh',
    price: 480_000,
    category: 'Jajan',
    status: 'waiting',
    ready_on: firstOfMonth(1),
  },
]

export const assistantSettings = {
  id: true,
  agreement_above: 500_000,
  exempt_categories: ['Belanja', 'Bensin'],
}
