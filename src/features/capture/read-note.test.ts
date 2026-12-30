import { expect, test } from 'vitest'
import { readNote } from './read-note'
import { CLEAR_NOTES, SAMPLE_ACCOUNTS, SAMPLE_NOW, UNCLEAR_NOTES } from './sample-notes'

const context = { now: SAMPLE_NOW, accountNames: SAMPLE_ACCOUNTS }

test.each(CLEAR_NOTES)('files "%s"', (note, entries) => {
  expect(readNote(note, context)).toEqual(entries)
})

test.each(UNCLEAR_NOTES)('does not guess at "%s"', (note) => {
  expect(readNote(note, context)).toBeNull()
})

test('a weekday that is today means next week', () => {
  expect(readNote('ingetin senam Rabu jam 7 pagi', context)).toMatchObject([
    { date: '2027-01-06' },
  ])
})

test('where to go and what to take along are read apart from the title', () => {
  const read = (note: string) =>
    readNote(note, { now: new Date('2026-03-10T08:00:00'), accountNames: [] })
  expect(
    read('Ingetin kontrol dokter di RS Contoh besok jam 10 pagi bawa KTP dan payung'),
  ).toMatchObject([
    {
      title: 'kontrol dokter',
      date: '2026-03-11',
      time: '10:00',
      outing: { place: 'RS Contoh', travelMinutes: null, bring: ['KTP', 'payung'] },
    },
  ])
  expect(read('ingetin buang sampah besok jam 7 pagi')?.[0]).not.toHaveProperty('outing')
})
