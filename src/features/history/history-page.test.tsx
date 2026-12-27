import { screen } from '@testing-library/react'
import { expect, test } from 'vitest'
import { setSignedIn, setTables } from '@/test/fake-supabase'
import { profiles } from '@/test/fixtures'
import { renderApp } from '@/test/render-app'

test('tells who did what', async () => {
  setTables({
    profiles,
    activity_log: [
      {
        id: 'one',
        table_name: 'recipes',
        action: 'insert',
        actor: 'second',
        payload: { name: 'Soto' },
        created_at: new Date().toISOString(),
      },
    ],
  })
  setSignedIn(true)
  renderApp('/history')
  expect(await screen.findByText('Soto')).toBeVisible()
  expect(await screen.findByText('Wulan, Menambah resep')).toBeVisible()
  expect(screen.getByRole('heading', { name: 'Hari ini' })).toBeVisible()
})

test('leaves the name out of money, because it belongs to both', async () => {
  setTables({
    profiles,
    activity_log: [
      {
        id: 'one',
        table_name: 'transactions',
        action: 'insert',
        actor: 'second',
        payload: { category: 'Belanja' },
        created_at: new Date().toISOString(),
      },
    ],
  })
  setSignedIn(true)
  renderApp('/history')
  expect(await screen.findByText('Belanja')).toBeVisible()
  expect(screen.getByText('Menambah transaksi')).toBeVisible()
  expect(screen.queryByText(/Wulan/)).toBeNull()
})
