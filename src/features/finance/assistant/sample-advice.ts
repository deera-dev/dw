import type { JudgedAdvice } from './advice'

export function sampleAdvice(patch: Partial<JudgedAdvice> = {}): JudgedAdvice {
  return {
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
    endsOn: '2027-01-31',
    recordDays: 105,
    readyOn: '2027-02-01',
    leftAfterReady: 520_000,
    monthlySpare: 300_000,
    savedOn: null,
    needsAgreement: false,
    sources: [
      {
        pocketId: null,
        name: null,
        left: 50_000,
        reachesOn: null,
        reachesOnAfter: null,
      },
      {
        pocketId: 'trip',
        name: 'Liburan',
        left: 2_750_000,
        reachesOn: '2027-04-01',
        reachesOnAfter: '2027-05-01',
      },
    ],
    ...patch,
  }
}
