import { describe, expect, test } from 'vitest'
import { describeMath, describeReasons, describeVerdict } from './describe-advice'
import { sampleAdvice } from './sample-advice'

describe('the verdict', () => {
  test('names the day when it is a wait', () => {
    expect(describeVerdict(sampleAdvice())).toBe('Tunggu 1\u00a0Februari')
    expect(describeVerdict(sampleAdvice({ verdict: 'yes' }))).toBe('Boleh')
    expect(describeVerdict(sampleAdvice({ verdict: 'no' }))).toBe('Jangan dulu')
    expect(describeVerdict(sampleAdvice({ verdict: 'unknown' }))).toBe('Belum bisa jawab')
  })
})

describe('the reasons', () => {
  test('of a wait say what is missing, what is left after, and what is allowed now', () => {
    expect(describeReasons(sampleAdvice())).toEqual([
      'Jajan tinggal 230.000, kurang 250.000. Hari itu terisi lagi, dan habis dibeli masih ada 520.000.',
      'Yang boleh sekarang: sampai 230.000.',
    ])
  })

  test('of a yes say what is left', () => {
    expect(describeReasons(sampleAdvice({ verdict: 'yes', price: 45_000 }))).toEqual([
      'Jajan cukup. Habis dibeli sisa 185.000 sampai 31 Januari.',
    ])
  })

  test('of a no say when it can be saved for', () => {
    const advice = sampleAdvice({
      verdict: 'no',
      price: 1_850_000,
      pocketId: null,
      pocketName: null,
      room: 255_000,
      monthlySpare: 300_000,
      savedOn: '2027-07-01',
    })
    expect(describeReasons(advice)).toEqual([
      'Belum dibagi tinggal 255.000, kurang 1.595.000. Tiga bulan lagi pun belum cukup.',
      'Kalau disisihkan 300.000 sebulan, kebeli 1 Juli.',
    ])
  })

  test('of a no without spare money give no day', () => {
    const advice = sampleAdvice({ verdict: 'no', savedOn: null, monthlySpare: 0 })
    expect(describeReasons(advice).at(-1)).toBe(
      'Belakangan ini belum ada sisa tiap bulan, jadi belum bisa dihitung kapan kebelinya.',
    )
  })

  test('of thin records give the plain numbers only', () => {
    const advice = sampleAdvice({ verdict: 'unknown', reason: 'records', recordDays: 9 })
    expect(describeReasons(advice)).toEqual([
      'Catatannya baru 9 hari. DW butuh sebulan buat tahu biasanya habis berapa.',
      'Jajan sisa 230.000. Kalau dibeli jadi -250.000.',
    ])
  })
})

test('the calculation shows every step', () => {
  const advice = sampleAdvice({
    pocketName: 'Makan',
    left: 1_370_000,
    held: [{ category: 'Belanja', amount: 1_250_000 }],
    room: 120_000,
  })
  expect(describeMath(advice).map(({ label, value }) => `${label} ${value}`)).toEqual([
    'Sisa Makan 1.370.000',
    'Biasanya masih buat Belanja -1.250.000',
    'Yang bisa dipakai 120.000',
  ])
})
