import { expect, test } from 'vitest'
import { splitIngredients } from './ingredients'

test.each([
  ['Ayam\nKunyit\n\nSerai', ['Ayam', 'Kunyit', 'Serai']],
  ['- Ayam 1 ekor\n2. Kunyit, parut', ['Ayam 1 ekor', 'Kunyit, parut']],
  ['Tempe, bawang putih, garam', ['Tempe', 'bawang putih', 'garam']],
  ['Santan 1,5 liter, daun salam', ['Santan 1,5 liter', 'daun salam']],
  ['', []],
])('reads %j', (text, ingredients) => {
  expect(splitIngredients(text)).toEqual(ingredients)
})
