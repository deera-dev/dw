import { expect, test } from 'vitest'
import {
  BANK,
  openEntryDatabase,
  saved,
  send,
  transfers,
  WALLET,
} from './money-entry-steps'

openEntryDatabase()

const NOON = '2026-12-10T12:00:00+07:00'

const picture = (key: string, patch: Record<string, unknown> = {}) =>
  send({
    source: 'statement',
    source_key: `picture-${key}:out:2026-12-10:50000:1`,
    merchant: 'Warung Contoh',
    category: 'Makan',
    occurred_at: NOON,
    ...patch,
  })

test('a picture of something the bank already mailed is not counted twice', async () => {
  await send({ merchant: 'WARUNG CONTOH' })
  expect(await picture('receipt')).toMatchObject({ status: 'merged', category: 'Makan' })
  expect(await saved()).toHaveLength(1)
})

test('bank mail that comes after the picture is not counted twice', async () => {
  await picture('receipt')
  expect(await send()).toMatchObject({ status: 'merged' })
  expect(await saved()).toHaveLength(1)
})

test('sending a picture again gives the same entry', async () => {
  const first = await picture('receipt')
  expect(await picture('receipt')).toEqual(first)
  expect(await saved()).toHaveLength(1)
})

test('two receipts of the same amount on one day are two entries', async () => {
  await picture('first')
  expect(await picture('second')).toMatchObject({ status: 'recorded' })
  expect(await saved()).toHaveLength(2)
})

test('a filled wallet moves money and is not spending', async () => {
  const topUp = { direction: 'transfer', category: null, to_account_id: WALLET }
  expect(await picture('topup', topUp)).toMatchObject({ status: 'transfer' })
  expect(await transfers()).toEqual([{ from: BANK, to: WALLET, amount: 50_000 }])
  expect(await saved()).toEqual([])
})
