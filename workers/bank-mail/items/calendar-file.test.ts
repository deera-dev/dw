import PostalMime from 'postal-mime'
import { expect, test } from 'vitest'
import { readItems } from './read-items'
import { SENT, SETTINGS } from './sample-items'
import { settingOf } from './settings'

const CLINIC = 'noreply@klinik.example'

const calendar = (extra: string[], method = 'REQUEST') =>
  [
    `From: ${CLINIC}`,
    'To: orang@example.com',
    'Subject: Jadwal kamu',
    'MIME-Version: 1.0',
    'Content-Type: multipart/mixed; boundary=batas',
    '',
    '--batas',
    'Content-Type: text/plain',
    '',
    'Terlampir.',
    '--batas',
    'Content-Type: text/calendar; name=jadwal.ics',
    'Content-Disposition: attachment; filename=jadwal.ics',
    '',
    'BEGIN:VCALENDAR',
    `METHOD:${method}`,
    'BEGIN:VEVENT',
    'UID:jadwal-1@klinik.example',
    'SUMMARY:Periksa yang rahasia',
    'LOCATION:Klinik Contoh\\, lantai',
    '  2',
    ...extra,
    'BEGIN:VALARM',
    'DTSTART:20200101T000000Z',
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
    '--batas--',
  ].join('\r\n')

async function readCalendar(text: string) {
  const setting = settingOf(CLINIC, SETTINGS)
  if (!setting) throw new Error('sender_missing')
  return readItems(await PostalMime.parse(text), setting, SETTINGS, SENT).items
}

test.each([
  ['DTSTART;TZID=Asia/Makassar:20270105T100000', '2027-01-05T02:00:00.000Z'],
  ['DTSTART:20270105T030000Z', '2027-01-05T03:00:00.000Z'],
  ['DTSTART;TZID=Europe/Paris:20270105T100000', null],
  ['DTSTART;VALUE=DATE:20270105', null],
])('a calendar file with %s', async (start, startsAt) => {
  expect(await readCalendar(calendar([start]))).toMatchObject([
    {
      kind: 'appointment',
      number: 'jadwal-1@klinik.example',
      title: 'Janji dokter',
      place: 'Klinik Contoh, lantai 2',
      day: '2027-01-05',
      startsAt,
    },
  ])
})

test('a calendar file can call the visit off', async () => {
  const start = 'DTSTART:20270105T030000Z'
  const states = await Promise.all(
    [calendar([start], 'CANCEL'), calendar([start, 'STATUS:CANCELLED'])].map(
      readCalendar,
    ),
  )
  expect(states.flat().map(({ state }) => state)).toEqual(['cancelled', 'cancelled'])
})
