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

const got = (label: string, amount: number, more: Partial<Money> = {}) =>
  spent(label, amount, { direction: 'in', ...more })

const move = (accountName: string | null, toAccountName: string) =>
  spent('pindah uang', 200_000, { direction: 'transfer', accountName, toAccountName })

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
  ['gaji masuk 8 juta', [got('gaji', 8_000_000)]],
  ['gaji masuk 5 juta ke BCA', [got('gaji', 5_000_000, { accountName: 'BCA' })]],
  ['gaji masuk ke BCA 5 juta', [got('gaji', 5_000_000, { accountName: 'BCA' })]],
  ['gaji wulan udah masuk 5jt', [got('gaji wulan', 5_000_000)]],
  [
    'terima gaji 5 juta dari kantor di bca',
    [got('gaji dari kantor', 5_000_000, { accountName: 'BCA' })],
  ],
  ['uang masuk 500 ribu', [got('uang masuk', 500_000)]],
  ['masuk 500 ribu ke dompet', [got('uang masuk', 500_000, { accountName: 'Dompet' })]],
  [
    'kemarin transferan masuk 500 ribu dari budi ke bca',
    [got('uang dari budi', 500_000, { accountName: 'BCA', date: YESTERDAY })],
  ],
  ['terima 500 ribu dari budi', [got('uang dari budi', 500_000)]],
  [
    'dapat Rp250.000 dari pak rt ke rekening bca',
    [got('uang dari pak rt', 250_000, { accountName: 'BCA' })],
  ],
  ['uang masuk 1,5 juta ke bri', [got('uang masuk', 1_500_000, { accountName: 'bri' })]],
  ['transfer 200 ribu ke budi', [spent('transfer ke budi', 200_000)]],
  [
    'tf ke tukang ledeng 200rb dari bca',
    [spent('transfer ke tukang ledeng', 200_000, { accountName: 'BCA' })],
  ],
  ['pindah 200 ribu dari BCA ke Dompet', [move('BCA', 'Dompet')]],
  ['pindahin uang 200 ribu dari BCA ke blu', [move('BCA', 'blu')]],
  ['transfer 200 ribu ke dompet', [move(null, 'Dompet')]],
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
  'pindah 200 ribu dari jajan ke makan',
  'pindah 200 ribu dari BCA ke BCA',
  'pindah 200 ribu ke jajan',
  'gaji belum masuk 5 juta',
  'gaji 2 juta ke mbak',
  'bayar gaji mbak 2 juta',
  'gaji ke 13 5 juta',
  'masuk ancol 50 ribu',
  'masuk 50 ribu di ancol',
  'uang masuk 500 ribu dari BCA',
  'uang masuk 500 ribu dari wulan',
  'terima 1 juta dari pinjaman budi',
  'transfer 200 ribu ke wulan',
  'transfer 200 ribu ke budi bayar utang',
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
