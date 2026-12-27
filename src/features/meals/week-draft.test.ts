import { expect, test } from 'vitest'
import { draftWeek, replaceDay } from './week-draft'

const today = '2026-12-10'

const recipe = (name: string, is_favorite = false) => ({ id: name, name, is_favorite })

const plan = (day: string, name: string, meal_type = 'malam') => ({
  meal_date: `2026-12-${day}`,
  meal_type,
  menu_description: name,
  recipe_id: null,
})

const recipes = ['Soto', 'Rendang', 'Tempe', 'Pecel'].map((name) => recipe(name))

const summary = (draft: ReturnType<typeof draftWeek>) =>
  draft.map(({ date, type, name }) => `${date.slice(8)} ${type} ${name}`)

test('fills seven evenings, what was eaten longest ago first, and repeats late', () => {
  const history = { plans: [plan('09', 'Soto'), plan('05', 'Tempe')], recipes, today }
  expect(summary(draftWeek(history))).toEqual([
    '11 malam Pecel',
    '12 malam Rendang',
    '13 malam Tempe',
    '14 malam Soto',
    '15 malam Pecel',
    '16 malam Rendang',
    '17 malam Tempe',
  ])
})

test('keeps what is planned and offers menus that were typed before', () => {
  const plans = [plan('02', 'Nasi uduk', 'sarapan'), plan('12', 'Soto', 'sarapan')]
  const names = summary(draftWeek({ plans, recipes, today }))
  expect(names).toHaveLength(6)
  expect(names).toContain('11 sarapan Nasi uduk')
  expect(names.some((name) => name.startsWith('12'))).toBe(false)
})

test('says nothing while there are too few dishes to choose from', () => {
  expect(draftWeek({ plans: [], recipes: recipes.slice(0, 2), today })).toEqual([])
})

test('another menu for one day leaves the other days alone', () => {
  const history = { plans: [], recipes: [...recipes, recipe('Sayur', true)], today }
  const draft = draftWeek(history).slice(0, 3)
  const next = replaceDay(draft, '2026-12-12', history)
  expect(summary(next)).toEqual(['11 malam Sayur', '12 malam Soto', '13 malam Rendang'])
})
