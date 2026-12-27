export type MoneyNote = {
  kind: 'money'
  direction: 'in' | 'out'
  amount: number
  label: string
  accountName: string | null
  date: string
}

export type ReminderNote = {
  kind: 'reminder'
  title: string
  category: 'umum' | 'obat' | 'tagihan' | 'cek_kesehatan' | 'kontrol_dokter'
  recurrence: 'sekali' | 'harian' | 'mingguan'
  date: string
  time: string
  otherTime: string | null
}

export type BodyNote =
  | { kind: 'water'; glasses: number }
  | { kind: 'smoking'; cigarettes: number }
  | { kind: 'weight'; kilograms: number }
  | { kind: 'pressure'; systolic: number; diastolic: number; pulse: number | null }

export type NoteEntry = MoneyNote | ReminderNote | BodyNote

const SAVED_AT_ONCE: NoteEntry['kind'][] = ['water', 'smoking']

export function needsCheck(entries: NoteEntry[]): boolean {
  return entries.some(({ kind }) => !SAVED_AT_ONCE.includes(kind))
}
