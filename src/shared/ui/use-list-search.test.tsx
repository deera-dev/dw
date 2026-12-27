import { screen, within } from '@testing-library/react'
import { expect, test } from 'vitest'
import { setSignedIn, setTables } from '@/test/fake-supabase'
import { profiles } from '@/test/fixtures'
import { renderApp } from '@/test/render-app'

const recipes = ['Ayam', 'Bakso', 'Capcay', 'Dadar', 'Empal', 'Gudeg', 'Pecel', 'Soto']

function setRecipes(names: string[]) {
  setTables({
    profiles,
    recipes: names.map((name, index) => ({
      id: name,
      name,
      ingredients: '',
      is_favorite: name === 'Gudeg',
      created_at: `2026-12-0${index + 1}T00:00:00+07:00`,
    })),
  })
  setSignedIn(true)
}

const shownNames = () =>
  screen
    .getAllByRole('button')
    .map(({ textContent }) => textContent?.trim().split(' ')[0] ?? '')
    .filter((name) => recipes.includes(name))

test('a list can be sorted and filtered, and the filter taken off again', async () => {
  setRecipes(recipes)
  const { user } = renderApp('/meals/recipes')
  await user.click(await screen.findByRole('button', { name: 'Saring dan urutkan' }))
  const sheet = within(await screen.findByRole('dialog'))
  await user.click(sheet.getByRole('radio', { name: 'Terbaru' }))
  await user.click(sheet.getByRole('button', { name: 'Lihat hasilnya' }))
  expect(await screen.findByText('Soto')).toBeVisible()
  expect(shownNames()[0]).toBe('Soto')

  await user.click(screen.getByRole('button', { name: 'Saring dan urutkan' }))
  await user.click(await screen.findByRole('radio', { name: 'Favorit' }))
  await user.click(screen.getByRole('button', { name: 'Lihat hasilnya' }))
  await user.click(await screen.findByRole('button', { name: 'Hapus saringan Favorit' }))
  expect(shownNames()).toHaveLength(8)
})

test('a short list stays without tools', async () => {
  setRecipes(recipes.slice(0, 3))
  renderApp('/meals/recipes')
  expect(await screen.findByText('Ayam')).toBeVisible()
  expect(screen.queryByRole('button', { name: 'Saring dan urutkan' })).toBeNull()
})
