import type { Email } from 'postal-mime'
import { readMoment } from '../values'
import { readCalendarFiles } from './calendar-file'
import { type ItemKind, itemOf, type MailItem } from './item'
import { daysIn, textAfter } from './item-text'
import { readReservationData } from './reservation-data'

type Booking = { label: string; kind?: Exclude<ItemKind, 'bill' | 'order'> }

const LABELS = {
  number: [
    'Kode Booking',
    'Kode Booking Anda',
    'Kode Pemesanan',
    'Kode Reservasi',
    'Nomor Reservasi',
    'Nomor Pesanan',
    'No. Pesanan',
    'No Order',
    'Order ID',
    'Booking Code',
    'Booking ID',
    'Booking Reference',
    'PNR',
  ],
  day: [
    'Tanggal Keberangkatan',
    'Tanggal Berangkat',
    'Keberangkatan',
    'Berangkat',
    'Departure Date',
    'Departure',
    'Check-in',
    'Tanggal Kunjungan',
    'Tanggal Konsultasi',
    'Tanggal Acara',
    'Jadwal',
    'Tanggal / Waktu',
  ],
  uncertainDay: ['Tanggal Booking', 'Tanggal', 'Date'],
  time: [
    'Jam Berangkat',
    'Departure Time',
    'Jam Kunjungan',
    'Jam',
    'Pukul',
    'Waktu',
    'Time',
  ],
  title: ['Nama Acara', 'Nama Event', 'Acara', 'Event', 'Rute', 'Route'],
  from: ['Stasiun Asal', 'Asal', 'Origin', 'Dari', 'From'],
  to: ['Stasiun Tujuan', 'Tujuan', 'Destination', 'Ke', 'To'],
  place: ['Lokasi', 'Location', 'Venue', 'Rumah Sakit', 'Klinik', 'Cabang', 'Tempat'],
}

const VISIT = 'Janji dokter'
const MOST_CHOICES = 4
const CANCELLED = /\b(?:dibatalkan|pembatalan|cancell?(?:ed|ation))\b/i
const BOOKED =
  /\be-?(?:tiket|ticket)|\b(?:konfirmasi (?:booking|pemesanan|reservasi|janji)|booking confirm|boarding pass|itinerary|jadwal (?:konsultasi|kunjungan))/i
const NOT_BOOKED =
  /\b(?:bukti|menunggu|segera lakukan) pembayaran|\b(?:invoice|receipt)\b/i
const NAMED = /\be-?(?:tiket|ticket) (?:untuk|for) (.+)$/i
const TRAVELS =
  /\b(?:kereta|pesawat|penerbangan|flight|train|bus|travel|hotel|check-in|stasiun|bandara)\b/i
const ENGLISH = /\b(?:your booking|booking confirmed|departure|your trip|your ticket)\b/i

function whenOf(lines: string[], sentOn: string) {
  const everything = lines.join(' ')
  const isEnglish = ENGLISH.test(everything)
  const ahead = (text: string, isSure: boolean) =>
    daysIn(text, isEnglish).filter((day) => (isSure ? day >= sentOn : day > sentOn))
  const stated = LABELS.day
    .map((label) => ahead(textAfter(lines, [label]) ?? '', true))
    .find((days) => days.length > 0)
  const guessed = LABELS.uncertainDay
    .map((label) => ahead(textAfter(lines, [label]) ?? '', false))
    .find((days) => days.length > 0)
  const days = stated ?? guessed ?? ahead(everything, true)
  const [day = null] = days
  if (days.length !== 1) {
    return { day: null, startsAt: null, choices: days.sort().slice(0, MOST_CHOICES) }
  }
  const labelled = [...LABELS.day, ...LABELS.uncertainDay, ...LABELS.time]
    .map((label) => textAfter(lines, [label]) ?? '')
    .map((text) =>
      readMoment(`${day} ${text.replace(/\d+[\s/.-]+\w+[\s/.,-]+\d{4}/, '')}`),
    )
  return { day, startsAt: labelled.find(Boolean) ?? null, choices: null }
}

function titleOf(
  subject: string,
  lines: string[],
  kind: ItemKind,
  label: string,
): string {
  if (kind === 'appointment') return VISIT
  const named = subject.match(NAMED)?.[1]
  const [from, to] = [textAfter(lines, LABELS.from), textAfter(lines, LABELS.to)]
  return (
    textAfter(lines, LABELS.title) ??
    named ??
    (from && to ? `${from} ke ${to}` : `Tiket ${label}`)
  )
}

export function readBooking(
  mail: Email,
  lines: string[],
  sentOn: string,
  { label, kind: known }: Booking,
): MailItem[] {
  const fromData = readReservationData(mail, label)
  if (fromData.length > 0) return fromData
  const subject = mail.subject ?? ''
  const everything = [subject, ...lines].join(' ')
  const kind = known ?? (TRAVELS.test(everything) ? 'trip' : 'event')
  const number = textAfter(lines, LABELS.number)?.match(/[\w/-]{4,}/)?.[0] ?? null
  const entries = readCalendarFiles(mail)
  if (entries.length > 0) {
    return entries.map(({ id, isCancelled, title, ...entry }, part) =>
      itemOf({
        ...entry,
        kind,
        label,
        part: number ? part : 0,
        number: number ?? id,
        title:
          kind === 'appointment'
            ? VISIT
            : (title ?? titleOf(subject, lines, kind, label)),
        state: isCancelled ? 'cancelled' : 'open',
        choices: entry.day || isCancelled ? null : [],
      }),
    )
  }
  if (!number) return []
  if (CANCELLED.test(subject))
    return [itemOf({ kind, label, number, state: 'cancelled' })]
  if (!BOOKED.test(everything) || NOT_BOOKED.test(subject)) return []
  return [
    itemOf({
      kind,
      label,
      number,
      state: 'open',
      title: titleOf(subject, lines, kind, label),
      place: textAfter(lines, LABELS.place),
      ...whenOf(lines, sentOn),
    }),
  ]
}
