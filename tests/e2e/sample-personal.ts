import { dateKey, daysAgo, now } from './sample-time'

const errand = (id: string, title: string, patch: object) => ({
  id,
  title,
  assigned_to: 'first',
  created_at: daysAgo(1).toISOString(),
  created_by: 'second',
  done_at: null,
  done_by: null,
  due_on: null,
  due_time: null,
  ...patch,
})

export const errands = [
  errand('water', 'Beli galon', { due_on: dateKey(0), due_time: '17:00:00' }),
  errand('lamp', 'Ganti lampu dapur yang mati sebelum tamu datang', {}),
  errand('laundry', 'Ambil cucian', { assigned_to: 'second', created_by: 'first' }),
  errand('bill', 'Kirim paket', {
    done_at: daysAgo(1).toISOString(),
    done_by: 'first',
  }),
]

const fact = (id: string, title: string, patch: object) => ({
  id,
  title,
  kind: 'service',
  detail: null,
  due_on: null,
  last_done_on: null,
  repeat_months: null,
  remind_days: 7,
  created_at: daysAgo(30).toISOString(),
  created_by: 'first',
  ...patch,
})

export const householdFacts = [
  fact('cooler', 'Servis AC', {
    due_on: dateKey(-3),
    last_done_on: dateKey(87),
    repeat_months: 3,
  }),
  fact('papers', 'STNK motor', { kind: 'document', due_on: dateKey(-200) }),
  fact('shoes', 'Ukuran sepatu Wulan', { kind: 'size', detail: '38' }),
  fact('taste', 'Wulan nggak suka pedas', { kind: 'preference' }),
]

export const outing = {
  id: 'outing',
  title: 'Arisan',
  category: 'umum',
  recurrence: 'sekali',
  start_at: new Date(now.getTime() + 2 * 3_600_000).toISOString(),
  daily_times: null,
  is_urgent: true,
  place: 'Rumah Bu Contoh',
  travel_minutes: null,
  bring: ['Kue', 'Uang arisan'],
  created_at: daysAgo(2).toISOString(),
}
