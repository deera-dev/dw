import { dateKey, daysAgo } from './sample-time'

const item = (id: string, patch: Record<string, unknown>) => ({
  id,
  kind: 'bill',
  status: 'open',
  label: 'Internet Contoh',
  title: null,
  period: `${dateKey(0).slice(0, 7)}-01`,
  day: null,
  starts_at: null,
  place: null,
  amount: null,
  pays_cash: false,
  is_automatic: false,
  is_estimated: false,
  choices: null,
  told_at: daysAgo(1).toISOString(),
  ...patch,
})

export const mailItems = [
  item('m1', { day: dateKey(-2), amount: 250_000 }),
  item('m2', { label: 'Pajak kendaraan', status: 'asking', choices: [] }),
  item('m3', {
    kind: 'trip',
    status: 'asking',
    label: 'Tiket Contoh',
    title: 'Kereta Stasiun Kota Contoh ke Stasiun Seberang',
    choices: [dateKey(-9), dateKey(-30)],
  }),
  item('m4', {
    kind: 'order',
    label: 'Pasar Contoh',
    title: 'Toko Sinar',
    amount: 85_000,
    pays_cash: true,
  }),
  item('m5', {
    kind: 'appointment',
    label: 'Klinik Contoh',
    title: 'Janji dokter',
    day: dateKey(-5),
    starts_at: daysAgo(-5).toISOString(),
    place: 'Klinik Contoh, lantai dua',
  }),
  item('m6', { label: 'Air Contoh', status: 'done', day: dateKey(3), amount: 90_000 }),
]
