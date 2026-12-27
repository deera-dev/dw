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
