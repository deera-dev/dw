import type { MoneyPlan, Pocket } from './plan'

export function samplePocket(name: string, patch: Partial<Pocket> = {}): Pocket {
  const pocket: Pocket = {
    id: name,
    name,
    kind: 'spending',
    ownerId: null,
    leftover: 'return',
    dueDay: null,
    dueOn: null,
    targetAmount: null,
    categories: [name],
    carried: 0,
    allocated: 0,
    previousAllocated: 0,
    spent: 0,
    available: 0,
    spentBy: {},
    ...patch,
  }
  return { ...pocket, available: pocket.carried + pocket.allocated - pocket.spent }
}

export function samplePlan(patch: Partial<MoneyPlan> = {}): MoneyPlan {
  return {
    month: '2026-12',
    firstMonth: '2026-11',
    monthStartDay: 1,
    openingAmount: 0,
    startsOn: '2026-12-01',
    endsOn: '2026-12-31',
    income: 6_000_000,
    isAllocated: true,
    unassigned: 300_000,
    unsorted: [{ category: 'Parkir', amount: 15_000 }],
    pockets: [
      samplePocket('Internet', {
        kind: 'bill',
        allocated: 375_000,
        previousAllocated: 375_000,
        dueDay: 28,
        dueOn: '2026-12-28',
      }),
      samplePocket('Makan', {
        categories: ['Belanja', 'Makan di luar'],
        allocated: 2_800_000,
        previousAllocated: 2_600_000,
        spent: 2_310_000,
        spentBy: { first: 910_000, second: 1_400_000 },
      }),
      samplePocket('Jajan Wulan', {
        ownerId: 'second',
        categories: ['Jajan'],
        allocated: 500_000,
        spent: 560_000,
        spentBy: { second: 560_000 },
      }),
      samplePocket('Dana darurat', {
        kind: 'goal',
        leftover: 'carry',
        targetAmount: 18_000_000,
        carried: 7_500_000,
        allocated: 1_500_000,
      }),
    ],
    ...patch,
  }
}
