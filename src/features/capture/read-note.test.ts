import { expect, test } from 'vitest'
import { needsCheck } from './entry'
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

test('water and cigarettes are saved at once, the rest is shown first', () => {
  const isShownFirst = (note: string) => needsCheck(readNote(note, context) ?? [])
  expect(isShownFirst('minum 2 gelas')).toBe(false)
  expect(isShownFirst('rokok')).toBe(false)
  expect(isShownFirst('bensin 100 ribu')).toBe(true)
  expect(isShownFirst('berat 70,5')).toBe(true)
  expect(isShownFirst('ingetin senam besok jam 6 pagi')).toBe(true)
  expect(isShownFirst('minum, bensin 100 ribu')).toBe(true)
})
