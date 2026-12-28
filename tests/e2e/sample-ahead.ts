import { dateKey } from './sample-time'

export const aheadTables = {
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
