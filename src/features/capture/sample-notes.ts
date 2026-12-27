import type { NoteEntry } from './entry'

export const SAMPLE_NOW = new Date('2026-12-30T14:00:00')
export const SAMPLE_ACCOUNTS = ['BCA', 'Dompet']

const TODAY = '2026-12-30'
const YESTERDAY = '2026-12-29'
const TOMORROW = '2026-12-31'

type Money = Extract<NoteEntry, { kind: 'money' }>
type Reminder = Extract<NoteEntry, { kind: 'reminder' }>

function spent(label: string, amount: number, more: Partial<Money> = {}): Money {
  return {
    kind: 'money',
    direction: 'out',
    amount,
    label,
    accountName: null,
    date: TODAY,
    ...more,
  }
}

function remind(title: string, date: string, time: string, more: Partial<Reminder> = {}) {
  return {
    kind: 'reminder',
    title,
    category: 'umum',
    recurrence: 'sekali',
    date,
    time,
    otherTime: null,
    ...more,
  } satisfies Reminder
}

export const CLEAR_NOTES: [string, NoteEntry[]][] = [
  ['bensin 100 ribu', [spent('bensin', 100_000)]],
  ['Bensin Rp100.000.', [spent('bensin', 100_000)]],
  ['beli sayur 35rb', [spent('sayur', 35_000)]],
  [
    'bayar internet 350 ribu pakai bca',
    [spent('internet', 350_000, { accountName: 'BCA' })],
  ],
  ['kemarin parkir 5000', [spent('parkir', 5_000, { date: YESTERDAY })]],
  ['makan siang 45rb kemarin', [spent('makan siang', 45_000, { date: YESTERDAY })]],
  ['50 ribu buat pulsa', [spent('pulsa', 50_000)]],
  ['gaji masuk 8 juta', [spent('gaji', 8_000_000, { direction: 'in' })]],
  ['minum', [{ kind: 'water', glasses: 1 }]],
  ['minum air putih 2 gelas', [{ kind: 'water', glasses: 2 }]],
  ['minum segelas', [{ kind: 'water', glasses: 1 }]],
  ['habis minum dua gelas', [{ kind: 'water', glasses: 2 }]],
  ['rokok 1 batang', [{ kind: 'smoking', cigarettes: 1 }]],
  ['berat 70,5', [{ kind: 'weight', kilograms: 70.5 }]],
  ['timbang hari ini 71 kg', [{ kind: 'weight', kilograms: 71 }]],
  ['tensi 118/76', [{ kind: 'pressure', systolic: 118, diastolic: 76, pulse: null }]],
  [
    'tensi 121 per 79 nadi 72',
    [{ kind: 'pressure', systolic: 121, diastolic: 79, pulse: 72 }],
  ],
  [
    'ingetin kontrol Jumat jam 9',
    [
      remind('kontrol', '2027-01-01', '09:00', {
        category: 'kontrol_dokter',
        otherTime: '21:00',
      }),
    ],
  ],
  ['ingetin angkat jemuran jam 5', [remind('angkat jemuran', TODAY, '17:00')]],
  ['ingetin jam 8 telepon bengkel', [remind('telepon bengkel', TODAY, '20:00')]],
  ['ingetin telepon bengkel jam 1 siang', [remind('telepon bengkel', TOMORROW, '13:00')]],
  [
    'ingatkan aku minum vitamin tiap hari jam 7 malam',
    [
      remind('minum vitamin', TODAY, '19:00', {
        category: 'obat',
        recurrence: 'harian',
      }),
    ],
  ],
  [
    'ingetin buang sampah tiap Senin jam 6 pagi',
    [remind('buang sampah', '2027-01-04', '06:00', { recurrence: 'mingguan' })],
  ],
  [
    'ingetin bayar listrik tanggal 5 jam 10.30 pagi',
    [remind('bayar listrik', '2027-01-05', '10:30', { category: 'tagihan' })],
  ],
  [
    'bensin 100 ribu, parkir 5 ribu, minum 2 gelas',
    [spent('bensin', 100_000), spent('parkir', 5_000), { kind: 'water', glasses: 2 }],
  ],
  [
    'belanja sayur 85 ribu, ingetin bayar arisan besok jam 9 pagi',
    [
      spent('belanja sayur', 85_000),
      remind('bayar arisan', TOMORROW, '09:00', { category: 'tagihan' }),
    ],
  ],
  [
    'tensi 118/76 terus berat 70,5',
    [
      { kind: 'pressure', systolic: 118, diastolic: 76, pulse: null },
      { kind: 'weight', kilograms: 70.5 },
    ],
  ],
]

export const UNCLEAR_NOTES = [
  '',
  'bensin 100',
  'bensin',
  '2 kopi 50 ribu',
  'makan sama Wulan 150 ribu',
  'Wulan minum 2 gelas',
  'pindah 200 ribu dari BCA ke Dompet',
  'top up ovo 100 ribu',
  'kasih adik 500 ribu',
  'dapat kembalian 20 ribu',
  'bayar internet 350 ribu pakai kartu baru',
  'belum bayar listrik 300 ribu',
  'kemarin bensin 100 ribu, parkir 5 ribu',
  'sabun dan sikat 50 ribu',
  'minum obat',
  'minum 40 gelas',
  'berat 7',
  'berat karung 50',
  'tensi 76/118',
  'tensi agak tinggi',
  'ingetin kontrol Jumat',
  'ingetin kontrol Jumat depan jam 9',
  'ingetin jam 9',
  'ingetin minum obat jam 8 dan jam 20',
  'ingetin Wulan minum vitamin jam 7 malam',
  'ingetin kontrol tanggal 31 Februari jam 9 pagi',
  'ingetin rapat hari ini jam 9 pagi',
  'hapus transaksi bensin 100 ribu',
  'ubah berat jadi 60',
  'menu besok malam sayur asem',
  'bensin 100 ribu, terus tadi ketemu tukang ledeng',
]
