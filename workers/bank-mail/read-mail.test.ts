import PostalMime from 'postal-mime'
import { expect, test } from 'vitest'
import { type Reading, readMail } from './read-mail'
import { sampleMail, table } from './sample-mail'

const read = async (parts: Parameters<typeof sampleMail>[0]): Promise<Reading> =>
  readMail(await PostalMime.parse(sampleMail(parts)))

const purchase = {
  Status: 'Berhasil',
  'Tanggal Transaksi': '27 Des 2026 12:10:05',
  'Jenis Transaksi': 'QRIS',
  Merchant: 'TOKO CONTOH &amp; ANAK',
  'Total Bayar': 'Rp 47.500,00',
}

test('reads a purchase from the table in the mail', async () => {
  expect(await read({ html: table(purchase) })).toEqual({
    direction: 'out',
    amount: 47_500,
    merchant: 'TOKO CONTOH & ANAK',
    isCash: false,
    occurredAt: '2026-12-27T05:10:05.000Z',
  })
})

test('reads plain text in English and takes the date of the mail without one', async () => {
  const text = [
    'Your transaction was successful.',
    'Transfer Type : BI FAST',
    'Beneficiary Name : ORANG CONTOH',
    'Amount : IDR 1,250,000.00',
  ].join('\r\n')
  expect(await read({ text })).toMatchObject({
    direction: 'out',
    amount: 1_250_000,
    merchant: 'ORANG CONTOH',
    occurredAt: '2026-12-27T05:15:00.000Z',
  })
})

test('knows money coming in and cash from a machine', async () => {
  const incoming = { Nominal: 'Rp500.000', 'Nama Pengirim': 'KANTOR CONTOH' }
  expect(
    await read({
      subject: 'Dana masuk berhasil diterima',
      html: table({ ...incoming, Status: 'Berhasil' }),
    }),
  ).toMatchObject({ direction: 'in', amount: 500_000, merchant: 'KANTOR CONTOH' })
  expect(
    await read({
      html: table({
        Status: 'Berhasil',
        'Jenis Transaksi': 'Tarik Tunai',
        Nominal: 'Rp300.000',
      }),
    }),
  ).toMatchObject({ direction: 'out', merchant: 'Tarik Tunai', isCash: true })
})

test.each([
  ['Kode OTP kamu 123456 untuk transaksi Rp50.000 di TOKO CONTOH'],
  ['Kode verifikasi: 0987'],
  ['Your one-time password is 445566. Amount: IDR 50,000.00'],
])('drops a mail with a code: %s', async (text) => {
  expect(await read({ text })).toBe('code')
})

test('a purchase that was confirmed with a code is still a purchase', async () => {
  const rows = { ...purchase, Otentikasi: 'TRANSAKSI DENGAN OTP' }
  expect(await read({ html: table(rows) })).toMatchObject({ amount: 47_500 })
})

test.each(['Gagal', 'Tidak Berhasil', 'Pending'])(
  'leaves out a transaction that says %s',
  async (status) => {
    expect(await read({ html: table({ ...purchase, Status: status }) })).toBe('other')
  },
)

test('tells apart mail without money and money it cannot read', async () => {
  expect(await read({ text: 'Kamu baru saja masuk di perangkat baru.' })).toBe('other')
  expect(await read({ text: 'Kamu belanja Rp50.000 di TOKO CONTOH.' })).toBe('unread')
  expect(await read({ html: table({ ...purchase, 'Total Bayar': 'USD 5.00' }) })).toBe(
    'unread',
  )
})
