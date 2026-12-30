import { dateKey } from './sample-time'

export const planDraft = {
  status: 'ready',
  isOn: true,
  isUndone: false,
  hasManyQuestions: false,
  filledAt: null,
  moneyNow: null,
  months: 3,
  left: 1_425_000,
  pockets: [
    { name: 'Listrik', kind: 'bill', dueDay: 12, amount: 350_000, usual: 350_000 },
    {
      name: 'Makan',
      kind: 'spending',
      dueDay: null,
      amount: 2_600_000,
      usual: 2_440_000,
    },
    { name: 'Dana darurat', kind: 'goal', dueDay: null, amount: 500_000, usual: 0 },
  ].map((pocket) => ({ pocketId: null, ...pocket })),
}

export const aheadTables = {
  plan_automation: {
    status: 'divided',
    isOn: true,
    isUndone: false,
    hasManyQuestions: false,
    filledAt: `${dateKey(0)}T05:30:00+07:00`,
  },
  menu_automation: { status: 'on', needed: 3 },
  staples_overview: {
    staples: [
      { title: 'Beras', lastBought: dateKey(9), lastsDays: 24, isOnList: true },
      { title: 'Galon', lastBought: dateKey(5), lastsDays: 7, isOnList: false },
      { title: 'Susu', lastBought: null, lastsDays: null, isOnList: false },
    ],
    ask: 'Susu',
  },
  order_ideas: {
    date: dateKey(0),
    meal: 'siang',
    isChosen: false,
    room: 640_000,
    ideas: [
      {
        name: 'Warung Contoh Bu Sari',
        kind: 'shop',
        price: 42_000,
        lastOn: dateKey(9),
        dishes: ['Nasi ayam bakar', 'Es teh manis'],
      },
      {
        name: 'Bakmi Contoh',
        kind: 'shop',
        price: 55_000,
        lastOn: dateKey(14),
        dishes: [],
      },
      { name: 'Rendang', kind: 'dish', price: null, lastOn: null, dishes: [] },
    ],
  },
}
