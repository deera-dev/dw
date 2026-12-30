import { screen, waitFor } from '@testing-library/react'
import { beforeEach, expect, test } from 'vitest'
import {
  recordedCalls,
  recordedWrites,
  setSignedIn,
  setTables,
} from '@/test/fake-supabase'
import { profiles } from '@/test/fixtures'
import { renderApp } from '@/test/render-app'

const origin = {
  id: 'origin',
  bank: 'Bank Contoh',
  account_id: null,
  last_mail_at: '2026-12-10T12:10:00+07:00',
  unread_count: 2,
}

function show(tables: Record<string, unknown> = {}, path = '/money/automation') {
  setTables({
    profiles,
    accounts: [
      { id: 'bank', name: 'Rekening', type: 'bank', initial_balance: 0 },
      { id: 'wallet', name: 'Dompet', type: 'cash', initial_balance: 0 },
    ],
    mail_origins: [origin],
    transfer_rules: [
      { id: 'top-up', match_key: 'isi saldo', direction: 'out', account_id: 'wallet' },
    ],
    category_rules: [
      { id: 'shop', match_key: 'toko sinar', direction: 'out', category: 'Belanja' },
    ],
    ...tables,
  })
  return renderApp(path)
}

beforeEach(() => setSignedIn(true))

test('the accounts page leads to what is recorded by itself', async () => {
  const { user } = show({}, '/money/accounts')
  await user.click(await screen.findByRole('link', { name: 'Catat otomatis' }))
  expect(await screen.findByRole('heading', { name: 'Catat otomatis' })).toBeVisible()
})

test('the accounts page stays quiet before the first mail', async () => {
  show({ mail_origins: [], transfer_rules: [], category_rules: [] }, '/money/accounts')
  expect(await screen.findByRole('button', { name: /^Dompet/ })).toBeVisible()
  expect(screen.queryByRole('link', { name: 'Catat otomatis' })).toBeNull()
})

test('chooses the account a bank writes about and tells what was not read', async () => {
  const { user } = show()
  const bank = await screen.findByRole('button', {
    name: /^Bank Contoh: Akunnya belum dipilih .*2 email tidak terbaca$/,
  })
  await user.click(bank)
  expect(await screen.findByText(/Bentuk emailnya belum dikenal/)).toBeVisible()
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  expect(await screen.findByRole('alert')).toHaveTextContent('Pilih akun.')
  await user.click(screen.getByRole('radio', { name: 'Rekening' }))
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  await waitFor(() =>
    expect(recordedWrites).toEqual([
      { table: 'mail_origins', action: 'update', value: { account_id: 'bank' } },
    ]),
  )
})

test('forgets who was called somebody else', async () => {
  const { user } = show({ known_parties: [{ match_key: 'kawan contoh', is_own: false }] })
  await user.click(
    await screen.findByRole('button', {
      name: 'kawan contoh Orang lain, bukan pindah uang',
    }),
  )
  await user.click(await screen.findByRole('button', { name: 'Hapus' }))
  await user.click(screen.getByRole('button', { name: 'Hapus' }))
  await waitFor(() =>
    expect(recordedWrites).toMatchObject([{ table: 'known_parties', action: 'delete' }]),
  )
})

test('forgets what was learned, after asking once more', async () => {
  const { user } = show()
  expect(
    await screen.findByRole('button', { name: 'isi saldo Pindah uang ke Dompet' }),
  ).toBeVisible()
  await user.click(screen.getByRole('button', { name: 'toko sinar Belanja' }))
  await user.click(await screen.findByRole('button', { name: 'Hapus' }))
  expect(screen.getByRole('alert')).toHaveTextContent('Lupakan toko sinar?')
  expect(recordedWrites).toEqual([])
  await user.click(screen.getByRole('button', { name: 'Hapus' }))
  await waitFor(() =>
    expect(recordedWrites).toMatchObject([{ table: 'category_rules', action: 'delete' }]),
  )
})

test('undoes a category that DW guessed for a shop', async () => {
  const { user } = show({
    shop_categories: [
      { match_key: 'seribu lentera', category: 'Hiburan', status: 'answered' },
      { match_key: 'toko sinar', category: 'Hiburan', status: 'answered' },
    ],
  })
  const guess = { name: 'seribu lentera Hiburan, tebakan DW' }
  await user.click(await screen.findByRole('button', guess))
  expect(screen.queryByRole('button', { name: /^toko sinar Hiburan/ })).toBeNull()
  expect(await screen.findByText(/kembali ke Lainnya/)).toBeVisible()
  await user.click(screen.getByRole('button', { name: 'Hapus' }))
  await user.click(screen.getByRole('button', { name: 'Hapus' }))
  await waitFor(() =>
    expect(recordedCalls).toContainEqual({
      name: 'undo_shop_category',
      args: { p_match_key: 'seribu lentera' },
    }),
  )
})
