import { screen, waitFor } from '@testing-library/react'
import { beforeEach, expect, test } from 'vitest'
import { setSignedIn, setTables } from '@/test/fake-supabase'
import { profiles } from '@/test/fixtures'
import { renderApp } from '@/test/render-app'
import { features } from './features'

beforeEach(() => {
  setTables({
    profiles,
    money_plan: null,
    recipes: Array.from({ length: 7 }, (_, index) => ({
      id: `soto-${index}`,
      name: `Soto ${index}`,
      ingredients: 'Ayam',
      is_favorite: false,
    })),
    reminders: [
      {
        id: 'internet',
        title: 'Bayar internet',
        category: 'tagihan',
        recurrence: 'bulanan',
        start_at: '2026-12-01T09:00:00+07:00',
        daily_times: null,
        is_active: true,
        is_urgent: true,
      },
    ],
  })
  setSignedIn(true)
})

async function searchFor(words: string) {
  const rendered = renderApp()
  await rendered.user.click(await screen.findByRole('link', { name: 'Cari' }))
  await rendered.user.type(await screen.findByLabelText('Cari apa aja'), words)
  return rendered
}

test('a feature is found by another word for it and opens its form', async () => {
  const { user } = await searchFor('timbang')
  expect(await screen.findByRole('heading', { name: 'Fitur' })).toBeVisible()
  await user.keyboard('{Enter}')
  expect(await screen.findByRole('dialog', { name: 'Catat berat' })).toBeVisible()
})

test('a record opens from the result and closing it leads back', async () => {
  const { user, history } = await searchFor('inter')
  await user.click(await screen.findByRole('button', { name: /Bayar internet/ }))
  expect(await screen.findByRole('dialog', { name: 'Ubah pengingat' })).toBeVisible()
  await user.click(screen.getByRole('button', { name: 'Tutup' }))
  await waitFor(() => expect(history.location.pathname).toBe('/search'))
  expect(await screen.findByLabelText('Cari apa aja')).toHaveValue('inter')
})

test('a typing slip still finds something and says it is a guess', async () => {
  await searchFor('intrenet')
  expect(await screen.findByText('Mungkin maksudnya ini.')).toBeVisible()
  expect(screen.getByRole('button', { name: /Bayar internet/ })).toBeVisible()
})

test('long results show five first', async () => {
  const { user } = await searchFor('soto')
  await user.click(await screen.findByRole('button', { name: 'Lihat semua, 7' }))
  expect(screen.getAllByRole('button', { name: /^Soto/ })).toHaveLength(7)
})

test('says so when nothing fits', async () => {
  await searchFor('zzzzzz')
  expect(await screen.findByText('Tidak ada yang cocok.')).toBeVisible()
})

test.each(features.filter(({ overlay }) => overlay))(
  '$title opens a form',
  async ({ title }) => {
    const { user } = await searchFor(title)
    await user.click(await screen.findByRole('button', { name: title }))
    expect(await screen.findByRole('dialog')).toBeVisible()
  },
)

test('money in and out keep their colours in the results', async () => {
  const transaction = {
    transaction_date: '2026-12-10',
    description: 'Contoh lentera',
    account_id: null,
  }
  setTables({
    profiles,
    transactions: [
      { ...transaction, id: 'in', type: 'pemasukan', category: 'Gaji', amount: 90_000 },
      { ...transaction, id: 'out', type: 'pengeluaran', category: 'Jajan', amount: 8000 },
    ],
  })
  await searchFor('lentera')
  expect(await screen.findByText('+90.000')).toHaveClass('text-money-in')
  expect(screen.getByText('-8.000')).toHaveClass('text-money-out')
})
