import type { MailItem } from '@/features/mail/api'

export const mailItem = (id: string, patch: Partial<MailItem> = {}): MailItem => ({
  id,
  kind: 'bill',
  status: 'open',
  label: 'Internet Contoh',
  title: null,
  ref: null,
  part: 0,
  customer: null,
  period: '2026-12-01',
  day: '2026-12-12',
  starts_at: null,
  place: null,
  amount: 250_000,
  pays_cash: false,
  is_automatic: false,
  is_estimated: false,
  repeats: false,
  choices: null,
  told_at: '2026-12-09T08:00:00+07:00',
  settled_at: null,
  reminder_id: null,
  created_at: '2026-12-09T08:00:00+07:00',
  ...patch,
})

export const parcel = (id: string, patch: Partial<MailItem> = {}) =>
  mailItem(id, {
    kind: 'order',
    label: 'Pasar Contoh',
    title: 'Toko Satu',
    period: null,
    day: null,
    amount: 85_000,
    ...patch,
  })

export const trip = (id: string, patch: Partial<MailItem> = {}) =>
  mailItem(id, {
    kind: 'trip',
    label: 'Tiket Contoh',
    title: 'Kereta A ke B',
    period: null,
    day: '2026-12-14',
    starts_at: '2026-12-14T09:30:00+07:00',
    place: 'Stasiun A',
    amount: null,
    ...patch,
  })
