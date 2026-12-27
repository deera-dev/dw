import { screen } from '@testing-library/react'
import { beforeEach, expect, test } from 'vitest'
import { setSignedIn, setTables } from '@/test/fake-supabase'
import { profiles } from '@/test/fixtures'
import { renderApp } from '@/test/render-app'
import { sampleAdvice } from './sample-advice'

beforeEach(() => setSignedIn(true))

test('without an account there is a way to add one', async () => {
  setTables({
    profiles,
    accounts: [],
    shopping_items: [{ id: 'egg', title: 'Telur', is_done: true, cleared_at: null }],
    purchase_advice: sampleAdvice(),
  })
  const { user, history } = renderApp('/meals/shopping')
  await user.click(await screen.findByRole('button', { name: 'Belanja selesai' }))
  await user.click(await screen.findByRole('button', { name: 'Tambah akun' }))
  expect(history.location.pathname).toBe('/money/accounts')
})
