import { screen, waitFor } from '@testing-library/react'
import { beforeEach, expect, test } from 'vitest'
import { toDateKey } from '@/shared/local-date'
import { recordedWrites, setSignedIn, setTables } from '@/test/fake-supabase'
import { profiles } from '@/test/fixtures'
import { renderApp } from '@/test/render-app'
import { invoke, startStandIn, toReply } from '@/test/stand-in-claude'

const rawon = {
  isFood: true,
  ingredients: [
    { name: 'Daging sapi', amount: '300 gram' },
    { name: 'Kluwek', amount: '3 biji' },
  ],
  steps: ['Rebus daging sampai empuk.', 'Tumis bumbu,\n lalu masukkan.'],
}

const plan = {
  id: 'plan',
  meal_date: toDateKey(new Date()),
  meal_type: 'malam',
  menu_description: 'Rawon',
  recipe_id: null,
}

beforeEach(() => {
  startStandIn()
  setSignedIn(true)
  setTables({ profiles, recipes: [], meal_plans: [plan], shopping_items: [] })
})

async function writeName(name: string) {
  const { user } = renderApp('/meals/recipes')
  await user.click(await screen.findByRole('button', { name: 'Tambah resep' }))
  await user.type(await screen.findByLabelText('Nama resep'), name)
  return user
}

test('fills in the recipe from its name, and saves only after a tap', async () => {
  invoke.mockResolvedValue(toReply(rawon))
  const user = await writeName('Rawon <b>')
  await user.click(screen.getByRole('button', { name: 'Isi bahannya' }))
  await waitFor(() =>
    expect(screen.getByLabelText('Bahan')).toHaveValue(
      'Daging sapi 300 gram\nKluwek 3 biji',
    ),
  )
  expect(screen.getByLabelText('Cara masak')).toHaveValue(
    'Rebus daging sampai empuk.\nTumis bumbu, lalu masukkan.',
  )
  expect(recordedWrites).toEqual([])
  const [, { body }] = invoke.mock.calls[0] ?? []
  expect(body.messages).toEqual([{ role: 'user', content: '<dish>Rawon  b </dish>' }])
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  await waitFor(() => expect(recordedWrites).toHaveLength(1))
})

test('what they wrote themselves is never replaced', async () => {
  invoke.mockResolvedValue(toReply(rawon))
  const user = await writeName('Rawon')
  await user.type(screen.getByLabelText('Cara masak'), 'Resep Ibu')
  await user.click(screen.getByRole('button', { name: 'Isi bahannya' }))
  await waitFor(() => expect(screen.getByLabelText('Bahan')).not.toHaveValue(''))
  expect(screen.getByLabelText('Cara masak')).toHaveValue('Resep Ibu')
  expect(screen.queryByRole('button', { name: 'Isi bahannya' })).toBeNull()
})

test.each([
  [toReply({ isFood: false, ingredients: [], steps: [] }), /belum kenal masakan ini/],
  [{ data: null, error: new Error('offline') }, 'Claude lagi tidak bisa dihubungi.'],
])('says it when there is no recipe', async (reply, problem) => {
  invoke.mockResolvedValue(reply)
  const user = await writeName('Meja')
  await user.click(screen.getByRole('button', { name: 'Isi bahannya' }))
  expect(await screen.findByText(problem)).toBeVisible()
  expect(screen.getByLabelText('Bahan')).toHaveValue('')
})

test('a planned menu without a recipe gets its ingredients from the shopping page', async () => {
  invoke.mockResolvedValue(toReply(rawon))
  const { user } = renderApp('/meals/shopping')
  await user.click(await screen.findByRole('button', { name: 'Isi bahan Rawon' }))
  expect(await screen.findByLabelText('Nama resep')).toHaveValue('Rawon')
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  await waitFor(() =>
    expect(recordedWrites).toMatchObject([
      {
        table: 'recipes',
        action: 'insert',
        value: { name: 'Rawon', ingredients: 'Daging sapi 300 gram\nKluwek 3 biji' },
      },
    ]),
  )
  expect(invoke).toHaveBeenCalledTimes(1)
})
