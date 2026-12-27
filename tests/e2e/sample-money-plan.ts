import { dateKey, month } from './sample-time'

const pocket = (
  id: string,
  name: string,
  allocated: number,
  spent: number,
  patch: Record<string, unknown> = {},
) => {
  const carried = Number(patch.carried ?? 0)
  return {
    id,
    name,
    kind: 'spending',
    leftover: 'return',
    dueDay: null,
    dueOn: null,
    targetAmount: null,
    categories: [name],
    carried,
    allocated,
    previousAllocated: allocated,
    spent,
    available: carried + allocated - spent,
    ...patch,
  }
}

export const moneyPlan = {
  month: month(0).slice(0, 7),
  firstMonth: month(1).slice(0, 7),
  monthStartDay: 25,
  openingAmount: 0,
  startsOn: dateKey(20),
  endsOn: dateKey(-9),
  income: 10_475_000,
  isAllocated: true,
  unassigned: 300_000,
  unsorted: [{ category: 'Listrik', amount: 350_000 }],
  pockets: [
    pocket('internet', 'Internet', 375_000, 0, { kind: 'bill', dueOn: dateKey(-1) }),
    pocket('rent', 'Sewa rumah', 2_500_000, 2_500_000, { kind: 'bill' }),
    pocket('food', 'Makan dan belanja', 2_800_000, 2_310_000, {
      categories: ['Belanja', 'Makan di luar'],
    }),
    pocket('fuel', 'Bensin', 600_000, 500_000),
    pocket('treats', 'Jajan', 500_000, 560_000),
    pocket('emergency', 'Dana darurat', 1_500_000, 0, {
      kind: 'goal',
      leftover: 'carry',
      carried: 7_500_000,
      targetAmount: 18_000_000,
    }),
  ],
}
