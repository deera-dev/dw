import {
  assistantSettings,
  moneyTodo,
  purchaseAdvice,
  purchases,
} from './sample-assistant'
import { healthTables } from './sample-health'
import {
  accountTransfers,
  categoryRules,
  mailOrigins,
  moneyEntries,
  transferRules,
} from './sample-money-entries'
import { moneyPlan } from './sample-money-plan'
import { dateKey, daysAgo, month, now } from './sample-time'
import { travelTables } from './sample-travel'

const profile = (id: string, name: string) => ({
  id,
  name,
  height_cm: 165,
  is_smoker: false,
  daily_water_target_glasses: 8,
  weekly_exercise_target_minutes: 150,
})

const transaction = (
  id: string,
  days: number,
  person: string,
  category: string,
  amount: number,
  description: string | null = null,
  type = 'pengeluaran',
) => ({
  id,
  type,
  category,
  amount,
  description,
  account_id: 'bank',
  recorded_by: person,
  transaction_date: dateKey(days),
  created_at: daysAgo(days).toISOString(),
})

const spending = [2_100_000, 1_850_000, 2_400_000, 1_600_000, 2_250_000, 1_900_000]

export const user = {
  id: 'first',
  aud: 'authenticated',
  role: 'authenticated',
  email: 'denny@deera.id',
  app_metadata: {},
  user_metadata: {},
  created_at: '2026-01-01T00:00:00Z',
}

export const tables: Record<string, unknown> = {
  profiles: [profile('first', 'denny'), profile('second', 'wulan')],
  accounts: [
    { id: 'bank', name: 'Rekening contoh', type: 'bank', initial_balance: 5_000_000 },
    { id: 'cash', name: 'Dompet', type: 'cash', initial_balance: 300_000 },
  ],
  transactions: [
    transaction('t1', 0, 'second', 'Belanja', 412_000, 'Pasar dan sabun cuci'),
    transaction('t2', 0, 'first', 'Bensin', 50_000),
    transaction('t3', 1, 'first', 'Makan di luar', 185_000, 'Makan siang'),
    transaction('t4', 2, 'second', 'Listrik', 350_000),
    transaction('t5', 2, 'first', 'Gaji', 3_000_000, null, 'pemasukan'),
  ],
  v_current_balance: [{ balance: 7_303_000 }],
  v_current_month_expense: [{ total_pengeluaran_bulan_ini: 997_000 }],
  v_monthly_summary: spending.flatMap((total, back) => [
    {
      month: month(back),
      type: 'pengeluaran',
      category: 'Belanja',
      total: total * 0.6,
      jumlah_transaksi: 8,
    },
    {
      month: month(back),
      type: 'pengeluaran',
      category: 'Listrik',
      total: total * 0.4,
      jumlah_transaksi: 1,
    },
    {
      month: month(back),
      type: 'pemasukan',
      category: 'Gaji',
      total: 3_000_000,
      jumlah_transaksi: 1,
    },
  ]),
  notes: [
    {
      id: 'n1',
      body: 'Titip salam dari Bu Contoh waktu ketemu di pasar',
      created_by: 'second',
      created_at: daysAgo(0).toISOString(),
      placed_at: null,
    },
    {
      id: 'n2',
      body: 'Ide kado: buku resep',
      created_by: 'first',
      created_at: daysAgo(1).toISOString(),
      placed_at: null,
    },
  ],
  recipes: [
    {
      id: 'r1',
      name: 'Soto ayam',
      ingredients: 'Ayam kampung\nKunyit\nSerai\nDaun jeruk',
      instructions: 'Rebus ayam sampai empuk.\nTumis bumbu, masukkan ke kuah.',
      is_favorite: true,
    },
    { id: 'r2', name: 'Tempe goreng', ingredients: 'Tempe, bawang putih' },
    { id: 'r3', name: 'Sayur asem', ingredients: 'Kacang panjang, jagung, asam' },
  ],
  shopping_items: [
    { id: 's1', title: 'Telur satu papan', is_done: true, cleared_at: null },
    { id: 's2', title: 'Sabun cuci piring', is_done: false, cleared_at: null },
    { id: 's3', title: 'Beras 5 kg', is_done: false, cleared_at: null },
    { id: 's4', title: 'Garam', is_done: true, cleared_at: now.toISOString() },
  ],
  latest_item_prices: [
    { title: 'Telur', price: 28_000, bought_on: dateKey(3) },
    { title: 'Beras 5 kg', price: 74_500, bought_on: dateKey(9) },
  ],
  meal_plans: [
    {
      id: 'p1',
      meal_date: dateKey(0),
      meal_type: 'siang',
      menu_description: 'Soto ayam',
      recipe_id: 'r1',
    },
    {
      id: 'p2',
      meal_date: dateKey(0),
      meal_type: 'malam',
      menu_description: 'Sayur asem, tempe goreng',
    },
  ],
  reminders: [
    {
      id: 'vitamin',
      title: 'Vitamin',
      category: 'obat',
      recurrence: 'harian',
      start_at: '2026-01-01T00:00:00Z',
      daily_times: ['07:00', '19:00'],
      is_urgent: true,
    },
    {
      id: 'internet',
      title: 'Bayar internet',
      category: 'tagihan',
      recurrence: 'bulanan',
      start_at: '2026-01-05T02:00:00Z',
      daily_times: null,
      is_urgent: false,
    },
    {
      id: 'anniversary',
      title: 'Hari jadi contoh',
      category: 'tanggal_penting',
      recurrence: 'tahunan',
      start_at: '2026-06-01T01:00:00Z',
      daily_times: null,
      is_urgent: false,
    },
  ],
  f_upcoming_reminders: [0, 1, 1, 3, 5].map((days, index) => ({
    reminder_id: index % 2 === 0 ? 'internet' : 'vitamin',
    title: index % 2 === 0 ? 'Bayar internet' : 'Vitamin',
    occurs_at: new Date(now.getTime() + days * 86_400_000 + index * 60_000).toISOString(),
  })),
  v_today_meals: [
    { id: 'm1', meal_type: 'siang', menu_description: 'Soto ayam' },
    { id: 'm2', meal_type: 'malam', menu_description: 'Sayur asem, tempe goreng' },
  ],
  f_today_reminders: [
    { reminder_id: 'r1', title: 'Bayar internet', occurs_at: now.toISOString() },
  ],
  money_plan: moneyPlan,
  money_todo: moneyTodo,
  purchase_advice: purchaseAdvice,
  purchases,
  assistant_settings: assistantSettings,
  money_entries: moneyEntries,
  account_transfers: accountTransfers,
  mail_origins: mailOrigins,
  transfer_rules: transferRules,
  category_rules: categoryRules,
  ...healthTables,
  ...travelTables,
}
