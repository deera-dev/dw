import { expect, test } from 'vitest'
import { FEATURES } from './catalog'
import { type Moment, pickFeature } from './pick-feature'

const today = '2026-12-27'
const usual: Moment = {
  hasMenu: false,
  hasDinner: true,
  isMoneyFresh: false,
  isAfternoon: false,
  hasMap: false,
}
const nothing = { known: [], shown: null }

test.each([
  [{}, 'chat'],
  [{ hasMenu: true }, 'shopping'],
  [{ hasDinner: false }, 'recipes'],
  [{ isAfternoon: true }, 'exercise'],
  [{ isMoneyFresh: true, hasMenu: true }, 'plan'],
] as const)('%o brings up %s', (moment, id) => {
  expect(pickFeature(nothing, { ...usual, ...moment }, today)).toBe(id)
})

test('one feature a day, gone once it is known', () => {
  const shown = { id: 'chat', day: today }
  const moment = { ...usual, hasMenu: true }
  expect(pickFeature({ known: [], shown }, moment, today)).toBe('chat')
  expect(pickFeature({ known: ['chat'], shown }, moment, today)).toBeNull()
  expect(pickFeature({ known: ['chat'], shown }, moment, '2026-12-28')).toBe('shopping')
})

test('stops when everything is known', () => {
  const known = FEATURES.map(({ id }) => id)
  expect(
    pickFeature({ known, shown: null }, { ...usual, hasMap: true }, today),
  ).toBeNull()
})
