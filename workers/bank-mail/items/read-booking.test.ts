import { expect, test } from 'vitest'
import { readFrom } from './sample-items'

const TICKET = 'halo@mail.tiket.example'
const CLINIC = 'noreply@klinik.example'

const withData = (data: unknown) =>
  `<html><script type="application/ld+json">${JSON.stringify(data)}</script><p>Hai</p></html>`

const train = (time: string, status = 'https://schema.org/ReservationConfirmed') => ({
  '@context': 'https://schema.org',
  '@type': 'TrainReservation',
  reservationNumber: 'ABC123',
  reservationStatus: status,
  reservationFor: {
    '@type': 'TrainTrip',
    departureStation: { name: 'Stasiun A' },
    arrivalStation: { name: 'Stasiun B' },
    departureTime: time,
  },
})

test('a ticket with its own data gives the trip and its time', async () => {
  const going = train('2027-01-12T09:30:00+07:00')
  const back = train('2027-01-14T18:00:00+07:00')
  const { items } = await readFrom(TICKET, 'E-tiket kamu', withData([going, going, back]))
  expect(items).toMatchObject([
    {
      kind: 'trip',
      number: 'ABC123',
      part: 0,
      title: 'Kereta Stasiun A ke Stasiun B',
      place: 'Stasiun A',
      day: '2027-01-12',
      startsAt: '2027-01-12T02:30:00.000Z',
    },
    { part: 1, day: '2027-01-14' },
  ])
})

test('a cancelled reservation says so, and broken data is passed over', async () => {
  const cancelled = train(
    '2027-01-12T09:30:00',
    'https://schema.org/ReservationCancelled',
  )
  const { items } = await readFrom(TICKET, 'E-tiket', withData(cancelled))
  expect(items).toMatchObject([{ state: 'cancelled', number: 'ABC123' }])
  const broken = '<script type="application/ld+json">{oops</script><p>Halo</p>'
  expect((await readFrom(TICKET, 'E-tiket', broken)).items).toEqual([])
})

test('an event ticket written out in lines', async () => {
  const { items } = await readFrom(TICKET, 'E-tiket kamu', [
    'Kode Booking Anda',
    '445566',
    'Nama Acara',
    'Konser Contoh',
    'Tanggal / Waktu',
    'Sabtu, 09 Januari 2027 19:30',
    'Lokasi',
    'Gedung Contoh',
  ])
  expect(items).toMatchObject([
    {
      kind: 'event',
      number: '445566',
      title: 'Konser Contoh',
      day: '2027-01-09',
      startsAt: '2027-01-09T12:30:00.000Z',
      place: 'Gedung Contoh',
      choices: null,
    },
  ])
})

test('the subject names the event when the mail has no line for it', async () => {
  const { items } = await readFrom(TICKET, 'Order 1, ini e-tiket untuk Pameran Contoh', [
    'Kode Booking Anda',
    '445566',
    'Tanggal / Waktu',
    'Sabtu, 09 Januari 2027',
  ])
  expect(items).toMatchObject([{ title: 'Pameran Contoh', startsAt: null }])
})

test('an appointment never says what it is for', async () => {
  const { items } = await readFrom(CLINIC, 'KONFIRMASI BOOKING', [
    'No Order : 7788',
    'Produk : Periksa yang rahasia',
    'Rumah Sakit : Rumah Sakit Contoh',
    'Tanggal Booking : 05-Jan-2027',
    'Jam : 10:00',
  ])
  expect(items).toMatchObject([
    {
      kind: 'appointment',
      title: 'Janji dokter',
      place: 'Rumah Sakit Contoh',
      day: '2027-01-05',
      startsAt: '2027-01-05T03:00:00.000Z',
    },
  ])
  expect(JSON.stringify(items)).not.toContain('rahasia')
})

test('a day that can be read in two ways is asked, not guessed', async () => {
  const { items } = await readFrom(TICKET, 'Your e-ticket', [
    'Booking ID: AB-1234',
    'Your flight',
    'Departure Date: 02/03/2027',
  ])
  expect(items).toMatchObject([
    { kind: 'trip', day: null, startsAt: null, choices: ['2027-02-03', '2027-03-02'] },
  ])
})

test('several days without a name are asked, and a past one is no choice', async () => {
  const { items } = await readFrom(CLINIC, 'Konfirmasi janji', [
    'Kode Booking: XY-1234',
    'Dibuat 20 Desember 2026',
    'Bisa 4 Januari 2027 atau 6 Januari 2027',
  ])
  expect(items).toMatchObject([{ day: null, choices: ['2027-01-04', '2027-01-06'] }])
})

test('a cancellation in words closes the booking', async () => {
  const { items } = await readFrom(TICKET, 'Pesanan kamu dibatalkan', [
    'Kode Booking: AB-1234',
  ])
  expect(items).toMatchObject([{ state: 'cancelled', number: 'AB-1234' }])
})

test.each([
  ['Promo tiket murah', ['Terbang mulai 9 Januari 2027']],
  ['Bukti pembayaran e-tiket', ['Kode Booking: AB-1234', 'E-tiket menyusul.']],
  ['Pembayaran diterima', ['Kode Booking: AB-1234', 'Terima kasih.']],
])('"%s" is not a ticket', async (subject, lines) => {
  expect((await readFrom(TICKET, subject, lines)).items).toEqual([])
})
