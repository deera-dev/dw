import { screen, waitFor, within } from '@testing-library/react'
import { beforeEach, expect, test, vi } from 'vitest'
import { said } from '@/test/said'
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

test('a receipt that is clear is saved at once', async () => {
  answerWith(lunch)
  await send('lunch')
  expect(
    await screen.findByText(said('Tersimpan: Warung Contoh, -Rp48.500')),
  ).toBeVisible()
  expect(screen.getByText('Hari ini, BCA, Makan')).toBeVisible()
  expect(screen.queryByRole('dialog')).toBeNull()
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
      remember: true,
    },
  ])
})

test('only the picture, the day and the names to choose from are sent', async () => {
  answerWith(lunch)
  await send('lunch')
  await screen.findByText(/^Tersimpan/)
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

test('an amount that is not clear is asked with one tap', async () => {
  answerWith({ ...lunch, parts: [30_000, 14_000] })
  const user = await send('lunch')
  const sheet = await screen.findByRole('dialog', { name: 'Tinggal ini' })
  expect(within(sheet).getByAltText('Foto struk')).toHaveAttribute('src', 'blob:lunch')
  expect(within(sheet).getByRole('button', { name: 'Rp48.500' })).toBeVisible()
  expect(recordedMoney()).toEqual([])
  await user.click(within(sheet).getByRole('button', { name: 'Rp44.000' }))
  expect(
    await screen.findByText(said('Tersimpan: Warung Contoh, -Rp44.000')),
  ).toBeVisible()
  expect(recordedMoney()).toHaveLength(1)
})

test('another amount can still be typed', async () => {
  answerWith({ ...lunch, unsure: ['amount'] })
  const user = await send('lunch')
  await user.click(await screen.findByRole('button', { name: 'Yang lain' }))
  const amount = screen.getByLabelText('Jumlah')
  await user.clear(amount)
  await user.type(amount, '43500')
  expect(recordedMoney()).toEqual([])
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  await waitFor(() => expect(recordedMoney()).toHaveLength(1))
  expect(recordedMoney()[0]).toMatchObject({ amount: 43_500 })
})

test('an account that the picture does not show is asked with one tap', async () => {
  answerWith({ ...lunch, account: null })
  const user = await send('lunch')
  await screen.findByText('Bayar pakai apa?')
  expect(recordedMoney()).toEqual([])
  await user.click(screen.getByRole('button', { name: 'OVO' }))
  await waitFor(() => expect(recordedMoney()).toHaveLength(1))
  expect(recordedMoney()[0]).toMatchObject({ account_id: 'wallet' })
})

test('filling up a wallet moves money instead of spending it', async () => {
  answerWith({ ...lunch, direction: 'transfer', toAccount: 'OVO', category: null })
  await send('topup')
  expect(await screen.findByText('Hari ini, BCA ke OVO')).toBeVisible()
  expect(recordedMoney()[0]).toMatchObject({
    direction: 'transfer',
    category: null,
    account_id: 'bank',
    to_account_id: 'wallet',
  })
})

test('a screenshot of money that came in is saved as money in', async () => {
  const transfer = { ...lunch, merchant: 'Budi Contoh', category: null }
  answerWith({
    ...transfer,
    direction: 'in',
    amount: 500_000,
    printedTotal: '+Rp500.000,00',
  })
  const user = await send('incoming')
  const sheet = await screen.findByRole('dialog', { name: 'Tinggal ini' })
  await user.click(within(sheet).getByRole('button', { name: 'Lainnya' }))
  expect(
    await screen.findByText(said('Tersimpan: Budi Contoh, +Rp500.000')),
  ).toBeVisible()
  expect(recordedMoney()).toEqual([
    expect.objectContaining({ direction: 'in', amount: 500_000, account_id: 'bank' }),
  ])
})

test('a screenshot of a salary needs no question', async () => {
  answerWith({ ...lunch, direction: 'in', merchant: 'Gaji Kantor', category: null })
  await send('salary')
  expect(await screen.findByText('Hari ini, BCA, Gaji')).toBeVisible()
  expect(recordedMoney()[0]).toMatchObject({ direction: 'in', category: 'Gaji' })
})
