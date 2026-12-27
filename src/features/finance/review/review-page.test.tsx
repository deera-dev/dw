import { screen, waitFor, within } from '@testing-library/react'
import { beforeEach, expect, test } from 'vitest'
import { recordedCalls, setSignedIn, setTables } from '@/test/fake-supabase'
import { profiles } from '@/test/fixtures'
import { renderApp } from '@/test/render-app'

const typed = {
  id: 'typed',
  account_id: 'wallet',
  amount: 100_000,
  category: 'Bensin',
  description: null,
  type: 'pengeluaran',
  recorded_by: 'first',
  transaction_date: '2026-12-10',
  created_at: '2026-12-10T08:00:00+07:00',
}

const entry = {
  id: 'entry',
  source: 'email',
  person_id: 'second',
  direction: 'out',
  amount: 47_500,
  merchant: 'Toko Sinar',
  note: null,
  category: null,
  account_id: 'bank',
  occurred_at: '2026-12-10T12:10:00+07:00',
  status: 'needs_review',
  reason: 'category',
  matched_transaction_id: null,
}

function show(patch: Record<string, unknown> = {}, path = '/money/review') {
  setTables(tablesWith(patch))
  return renderApp(path)
}

function tablesWith(patch: Record<string, unknown>) {
  return {
    profiles,
    transactions: [typed],
    accounts: [
      { id: 'bank', name: 'Rekening', type: 'bank', initial_balance: 0 },
      { id: 'wallet', name: 'Dompet', type: 'cash', initial_balance: 0 },
    ],
    money_entries: [{ ...entry, ...patch }],
  }
}

const answers = (call = 'review_money_entry') =>
  recordedCalls.filter(({ name }) => name === call).map(({ args }) => args)

beforeEach(() => setSignedIn(true))

test('the transactions page leads to what has to be checked', async () => {
  const { user } = show({}, '/money')
  await user.click(await screen.findByRole('link', { name: '1 perlu dicek Lihat' }))
  expect(await screen.findByRole('heading', { name: 'Perlu dicek' })).toBeVisible()
})

test('saves the category and remembers the shop', async () => {
  const { user } = show()
  await user.click(await screen.findByRole('button', { name: 'Simpan' }))
  expect(await screen.findByRole('alert')).toHaveTextContent('Isi kategorinya.')
  await user.click(await screen.findByRole('button', { name: 'Bensin' }))
  expect(screen.queryByRole('alert')).toBeNull()
  expect(
    screen.getByRole('checkbox', { name: 'Toko Sinar selalu ke sini' }),
  ).toBeChecked()
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  await waitFor(() =>
    expect(answers()).toEqual([
      {
        p_entry_id: 'entry',
        p_action: 'save',
        p_category: 'Bensin',
        p_remember: true,
        p_account_id: 'bank',
      },
    ]),
  )
})

test('asks for the account only when it is unknown', async () => {
  const { user } = show({ reason: 'account', account_id: null, category: 'Bensin' })
  await user.click(await screen.findByRole('radio', { name: 'Dompet' }))
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  await waitFor(() => expect(answers()).toMatchObject([{ p_account_id: 'wallet' }]))
})

test('uses the account that another card taught while this one was open', async () => {
  const second = { ...entry, id: 'second', merchant: 'Warung Lain', account_id: null }
  const tables = tablesWith({ account_id: null })
  setTables({ ...tables, money_entries: [...tables.money_entries, second] })
  const { user } = renderApp('/money/review')
  const [card] = await screen.findAllByRole('listitem')
  const first = within(card as HTMLElement)
  await user.click(await first.findByRole('radio', { name: 'Rekening' }))
  await user.click(await first.findByRole('button', { name: 'Bensin' }))
  setTables({ ...tables, money_entries: [{ ...second, account_id: 'bank' }] })
  await user.click(first.getByRole('button', { name: 'Simpan' }))
  await waitFor(() => expect(screen.queryByRole('group', { name: 'Akun' })).toBeNull())
  await user.click(screen.getByRole('button', { name: 'Bensin' }))
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  await waitFor(() =>
    expect(answers()).toMatchObject([
      { p_entry_id: 'entry', p_account_id: 'bank' },
      { p_entry_id: 'second', p_account_id: 'bank' },
    ]),
  )
})

test('leads to a new account when there is none to choose', async () => {
  setTables({ ...tablesWith({ account_id: null }), accounts: [] })
  const { user } = renderApp('/money/review')
  expect(await screen.findByText(/^Belum ada akun buat/)).toBeVisible()
  await user.click(screen.getByRole('button', { name: 'Tambah akun' }))
  expect(await screen.findByRole('dialog', { name: 'Akun baru' })).toBeVisible()
})

test('one answer makes it a transfer between our own accounts', async () => {
  const { user } = show()
  await user.click(await screen.findByRole('radio', { name: 'Pindah uang' }))
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  expect(await screen.findByRole('alert')).toHaveTextContent('Pilih dua akun')
  expect(screen.queryByRole('radio', { name: 'Rekening' })).toBeNull()
  await user.click(screen.getByRole('radio', { name: 'Dompet' }))
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  await waitFor(() =>
    expect(answers('review_as_transfer')).toEqual([
      {
        p_entry_id: 'entry',
        p_account_id: 'bank',
        p_other_account_id: 'wallet',
        p_remember: true,
      },
    ]),
  )
})

test('shows what may be the same and takes the answer', async () => {
  const { user } = show({
    reason: 'possible_double',
    amount: 100_000,
    matched_transaction_id: 'typed',
  })
  expect(
    await screen.findByText(/^Sudah ada Bensin, 100.000, Dompet, .*jumlahnya sama\.$/),
  ).toBeVisible()
  await user.click(screen.getByRole('button', { name: 'Ini sama' }))
  await waitFor(() =>
    expect(answers()).toEqual([{ p_entry_id: 'entry', p_action: 'same' }]),
  )
})
