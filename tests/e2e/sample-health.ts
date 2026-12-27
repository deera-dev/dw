import { dateKey, daysAgo, now } from './sample-time'

export const healthTables: Record<string, unknown[]> = {
  pregnancy_profile: [
    {
      id: 'tracked',
      is_enabled: true,
      tracking_mode: 'siklus',
      last_period_date: dateKey(9),
      cycle_length_days: 28,
      updated_by: 'second',
    },
  ],
  pregnancy_checklist_items: [
    { id: 'c1', title: 'Contoh yang sudah siap', is_done: true },
    { id: 'c2', title: 'Contoh yang belum', is_done: false },
  ],
  pregnancy_emergency_contacts: [
    { id: 'k1', name: 'Klinik contoh', role: 'Klinik', phone: '021 000 0000' },
  ],
  water_logs: [
    {
      id: 'w1',
      created_by: 'first',
      amount_glasses: 5,
      recorded_at: now.toISOString(),
    },
    {
      id: 'w2',
      created_by: 'second',
      amount_glasses: 3,
      recorded_at: now.toISOString(),
    },
  ],
  blood_pressure_logs: ['first', 'second'].flatMap((person, side) =>
    [0, 2, 4].map((days) => ({
      id: `${person}-${days}`,
      created_by: person,
      systolic: 118 + days - side * 4,
      diastolic: 76 + side,
      pulse: 72,
      recorded_at: daysAgo(days).toISOString(),
    })),
  ),
  exercise_logs: [
    {
      id: 'e1',
      created_by: 'first',
      activity: 'Pemanasan (peregangan ringan & jalan di tempat)',
      duration_minutes: 40,
      recorded_at: now.toISOString(),
    },
  ],
  weight_logs: [0, 7, 14, 21, 28].flatMap((days, index) => [
    {
      id: `a${days}`,
      created_by: 'first',
      weight_kg: 70 + index * 0.4,
      recorded_at: daysAgo(days).toISOString(),
    },
    {
      id: `b${days}`,
      created_by: 'second',
      weight_kg: 60 - index * 0.2,
      recorded_at: daysAgo(days).toISOString(),
    },
  ]),
}
