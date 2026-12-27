import { expect, test } from 'vitest'
import { missingIngredients, splitIngredients } from './ingredients'

test.each([
  ['Ayam\nKunyit\n\nSerai', ['Ayam', 'Kunyit', 'Serai']],
  ['- Ayam 1 ekor\n2. Kunyit, parut', ['Ayam 1 ekor', 'Kunyit, parut']],
  ['Tempe, bawang putih, garam', ['Tempe', 'bawang putih', 'garam']],
  ['Santan 1,5 liter, daun salam', ['Santan 1,5 liter', 'daun salam']],
  ['', []],
])('reads %j', (text, ingredients) => {
  expect(splitIngredients(text)).toEqual(ingredients)
})

test('takes what the planned recipes need and is not on the list, once', () => {
  const recipes = [
    { id: 'soup', ingredients: 'Ayam\nGaram' },
    { id: 'fried', ingredients: 'Tempe, garam' },
    { id: 'unplanned', ingredients: 'Udang' },
    { id: 'empty', ingredients: null },
  ]
  const meals = ['soup', 'fried', 'empty', null].map((id) => ({ recipe_id: id }))
  expect(missingIngredients(meals, recipes, [{ title: ' ayam' }])).toEqual([
    'Garam',
    'Tempe',
  ])
})
