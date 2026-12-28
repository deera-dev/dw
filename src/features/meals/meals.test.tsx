import { screen, waitFor } from '@testing-library/react'
import { beforeEach, expect, test } from 'vitest'
import { addDays, toDateKey } from '@/shared/local-date'
import { recordedWrites, setSignedIn, setTables } from '@/test/fake-supabase'
import { profiles } from '@/test/fixtures'
import { renderApp } from '@/test/render-app'

const today = toDateKey(new Date())

const soto = {
  id: 'soto',
  name: 'Soto ayam',
  ingredients: 'Ayam, kunyit',
  instructions: 'Rebus ayam.',
  is_favorite: false,
}

const plan = {
  id: 'plan',
  meal_date: today,
  meal_type: 'siang',
  menu_description: 'Gado-gado',
  recipe_id: null,
  created_by: 'second',
}

beforeEach(() => {
  setTables({ profiles, recipes: [soto], meal_plans: [plan] })
  setSignedIn(true)
})

test('plans a meal from a recipe', async () => {
  const { user } = renderApp('/meals')
  await user.click(await screen.findByRole('button', { name: 'Belum ada menu Malam' }))
  await user.click(await screen.findByRole('radio', { name: 'Soto ayam' }))
  expect(screen.getByLabelText('Menu')).toHaveValue('Soto ayam')
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
  expect(recordedWrites).toEqual([
    {
      table: 'meal_plans',
      action: 'upsert',
      value: [
        {
          meal_date: today,
          meal_type: 'malam',
          menu_description: 'Soto ayam',
          recipe_id: 'soto',
          is_ordered: false,
          created_by: 'first',
        },
      ],
    },
  ])
})

test('asks for the menu and saves nothing without it', async () => {
  const { user } = renderApp('/meals')
  await user.click(await screen.findByRole('button', { name: 'Belum ada menu Malam' }))
  await user.click(await screen.findByRole('button', { name: 'Simpan' }))
  expect(await screen.findByRole('alert')).toHaveTextContent('Isi menunya.')
  expect(recordedWrites).toEqual([])
})

test('moves to another week and opens the chosen day', async () => {
  const { user, history } = renderApp('/meals')
  await user.click(await screen.findByRole('button', { name: 'Minggu berikutnya' }))
  await waitFor(() => expect(history.location.href).toContain(addDays(today, 7)))
  await screen.findByRole('button', { name: 'Belum ada menu Siang' })
})

test('reads a recipe and changes it', async () => {
  const { user } = renderApp('/meals/recipes')
  await user.click(await screen.findByRole('button', { name: /^Soto ayam/ }))
  expect(await screen.findByText('Rebus ayam.')).toBeVisible()
  await user.click(screen.getByRole('button', { name: 'Ubah' }))
  const name = await screen.findByLabelText('Nama resep')
  await user.clear(name)
  await user.type(name, 'Soto Lamongan')
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
  expect(recordedWrites).toMatchObject([
    { table: 'recipes', action: 'update', value: { name: 'Soto Lamongan' } },
  ])
})
