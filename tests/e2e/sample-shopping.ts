import { dateKey, now } from './sample-time'

export const shoppingTables = {
  shopping_items: [
    { id: 's1', title: 'Telur satu papan', is_done: true, cleared_at: null },
    { id: 's2', title: 'Sabun cuci piring', is_done: false, cleared_at: null },
    { id: 's3', title: 'Beras 5 kg', is_done: false, cleared_at: null },
    { id: 's5', title: 'Daging sapi 1 kg', is_done: false, cleared_at: null },
    { id: 's4', title: 'Garam', is_done: true, cleared_at: now.toISOString() },
  ],
  latest_item_prices: [
    {
      title: 'Daging sapi',
      unit: 'kg',
      price: 145_000,
      total: 72_500,
      bought_on: dateKey(6),
    },
    { title: 'Tempe', unit: 'piece', price: 8_000, total: 8_000, bought_on: dateKey(4) },
    {
      title: 'Bawang putih',
      unit: 'kg',
      price: 42_000,
      total: 10_500,
      bought_on: dateKey(4),
    },
    {
      title: 'Telur',
      unit: 'piece',
      price: 28_000,
      total: 28_000,
      bought_on: dateKey(3),
    },
    {
      title: 'Beras 5 kg',
      unit: 'piece',
      price: 74_500,
      total: 74_500,
      bought_on: dateKey(9),
    },
  ],
}
