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
