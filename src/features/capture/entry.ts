export type MoneyNote = {
  kind: 'money'
  direction: 'in' | 'out' | 'transfer'
  amount: number
  label: string
  accountName: string | null
  toAccountName?: string | null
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

export type ErrandNote = {
  kind: 'errand'
  title: string
  assignedTo: string | null
  forName: string | null
  date: string | null
  time: string | null
  otherTime: string | null
}

export type BodyNote =
  | { kind: 'water'; glasses: number }
  | { kind: 'smoking'; cigarettes: number }
  | { kind: 'weight'; kilograms: number }
  | { kind: 'pressure'; systolic: number; diastolic: number; pulse: number | null }

export type PlanNote =
  | { kind: 'exercise'; activity: string; minutes: number }
  | { kind: 'meal'; meal: 'sarapan' | 'siang' | 'malam'; menu: string; date: string }
  | { kind: 'importantDate'; title: string; date: string }
  | { kind: 'trip'; destination: string; date: string | null }
  | { kind: 'wish'; place: string }

export type FreeNote =
  { kind: 'note'; body: string } | { kind: 'shopping'; title: string }

export type NoteEntry =
  MoneyNote | ReminderNote | ErrandNote | BodyNote | PlanNote | FreeNote
