import { dateKey, daysAgo, now } from './sample-time'

export const travelTables: Record<string, unknown[]> = {
  travel_plans: [
    {
      id: 'trip',
      destination: 'Kota contoh',
      planned_date: dateKey(-20),
      budget: 2_500_000,
      status: 'rencana',
      expense_transaction_id: null,
      created_at: daysAgo(3).toISOString(),
    },
    {
      id: 'done',
      destination: 'Desa contoh',
      planned_date: dateKey(90),
      budget: null,
      status: 'selesai',
      expense_transaction_id: null,
      created_at: daysAgo(100).toISOString(),
    },
  ],
  travel_checklist_items: [
    { id: 'i1', title: 'Pesan tiket atau kendaraan', is_done: true },
    { id: 'i2', title: 'Pesan penginapan', is_done: false },
  ],
  travel_wishlist: [{ id: 'w1', place_name: 'Pantai contoh', notes: null }],
  locations: ['first', 'second'].map((id, index) => ({
    profile_id: id,
    latitude: -6.2 + index * 0.02,
    longitude: 106.8,
    speed_mps: null,
    is_sharing: true,
    arrived_at: daysAgo(0.1).toISOString(),
    updated_at: now.toISOString(),
  })),
  saved_places: [
    {
      id: 'warung',
      name: 'Warung contoh',
      category: 'resto_cafe',
      latitude: -6.21,
      longitude: 106.81,
      notes: null,
    },
  ],
  activity_log: [
    {
      id: 'l1',
      table_name: 'recipes',
      action: 'insert',
      actor: 'second',
      payload: { name: 'Soto ayam' },
      created_at: now.toISOString(),
    },
    {
      id: 'l2',
      table_name: 'water_logs',
      action: 'insert',
      actor: 'first',
      payload: {},
      created_at: daysAgo(1).toISOString(),
    },
  ],
}
