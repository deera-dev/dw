import { screen, waitFor, within } from '@testing-library/react'
import { beforeEach, expect, test, vi } from 'vitest'
import {
  answerWith,
  invoke,
  lunch,
  recordedMoney,
  send,
  startReceipts,
  today,
} from './test-support/receipts'

vi.mock('@/features/capture/shrink-picture', () => ({ shrinkPicture: vi.fn() }))

beforeEach(startReceipts)

test('a receipt is shown with its picture before it is saved', async () => {
  answerWith(lunch)
  const user = await send('lunch')
  const sheet = await screen.findByRole('dialog', { name: 'Sebelum disimpan' })
  expect(sheet).toHaveTextContent('Rp48.500')
  expect(sheet).toHaveTextContent('Hari ini, BCA, Makan')
  expect(within(sheet).getByAltText('Foto struk')).toHaveAttribute('src', 'blob:lunch')
  expect(recordedMoney()).toEqual([])
  await user.click(within(sheet).getByRole('button', { name: 'Simpan' }))
  expect(await screen.findByText('Tersimpan: Uang keluar, Rp48.500')).toBeVisible()
  expect(recordedMoney()).toEqual([
    {
      source: 'statement',
      source_key: `picture-lunch:out:${today}:48500:1`,
      direction: 'out',
      amount: 48_500,
      merchant: 'Warung Contoh',
      note: null,
      category: 'Makan',
      account_id: 'bank',
      to_account_id: null,
      occurred_at: new Date(`${today}T12:40:00`).toISOString(),
    },
  ])
})

test('only the picture, the day and the names to choose from are sent', async () => {
  answerWith(lunch)
  await send('lunch')
  await screen.findByRole('dialog')
  const [[, { body }] = []] = invoke.mock.calls
  const { task, messages, tools } = body
  expect({ task, tools }).toEqual({ task: 'receipt', tools: [] })
  expect(messages).toHaveLength(1)
  const [picture, words] = messages[0].content
  expect(picture.source.data).toBe('c2FtcGxl')
  expect(words.text).toBe(`<today>${today}</today>
<accounts>
- BCA
- OVO
</accounts>
<categories direction="out">
- Makan
</categories>
<categories direction="in">

</categories>
<shopping>
- Telur
</shopping>`)
})

test('an amount that is not clear is asked with its field open', async () => {
  answerWith({ ...lunch, unsure: ['amount'] })
  const user = await send('lunch')
  await screen.findByText('Angkanya kurang jelas. Cek jumlahnya.')
  const amount = screen.getByLabelText('Jumlah')
  await user.clear(amount)
  await user.type(amount, '43500')
  expect(screen.queryByText('Angkanya kurang jelas. Cek jumlahnya.')).toBeNull()
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  await waitFor(() => expect(recordedMoney()).toHaveLength(1))
  expect(recordedMoney()[0]).toMatchObject({ amount: 43_500 })
})

test('an account that the picture does not show has to be picked', async () => {
  answerWith({ ...lunch, account: null })
  const user = await send('lunch')
  await user.click(await screen.findByRole('button', { name: 'Simpan' }))
  expect(await screen.findByRole('alert')).toHaveTextContent('Pilih akun.')
  expect(recordedMoney()).toEqual([])
})

test('filling up a wallet moves money instead of spending it', async () => {
  answerWith({ ...lunch, direction: 'transfer', toAccount: 'OVO', category: null })
  const user = await send('topup')
  const sheet = await screen.findByRole('dialog')
  expect(sheet).toHaveTextContent('Hari ini, BCA ke OVO')
  await user.click(within(sheet).getByRole('button', { name: 'Simpan' }))
  await waitFor(() => expect(recordedMoney()).toHaveLength(1))
  expect(recordedMoney()[0]).toMatchObject({
    direction: 'transfer',
    category: null,
    account_id: 'bank',
    to_account_id: 'wallet',
  })
})
