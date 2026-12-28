import { describe, expect, test } from 'vitest'
import {
  BANK,
  openEntryDatabase,
  review,
  saved,
  send,
  transfers,
  WALLET,
} from './money-entry-steps'
import { db } from './money-plan-steps'

openEntryDatabase()

const topUp = { from: BANK, to: WALLET, amount: 200_000 }
const out = { amount: 200_000, account_id: BANK, merchant: 'WULAN CONTOH' }
const into = {
  amount: 200_000,
  account_id: WALLET,
  direction: 'in',
  merchant: 'DENNY CONTOH',
}
const unnamed = { ...into, merchant: null }
const later = (time: string) => ({ occurred_at: `2026-12-10T${time}:00+07:00` })

test('a named transfer is not spending', async () => {
  const answer = await send({
    source: 'note',
    direction: 'transfer',
    amount: 200_000,
    to_account_id: WALLET,
  })
  expect(answer.status).toBe('transfer')
  expect(await saved()).toEqual([])
  expect(await transfers()).toEqual([topUp])
})

test('money that leaves one account and reaches the other is one transfer', async () => {
  await send(out)
  expect(await send({ ...into, ...later('10:02') })).toMatchObject({ status: 'transfer' })
  expect(await saved()).toEqual([])
  expect(await transfers()).toEqual([topUp])
})

test('it does not matter which side arrives first', async () => {
  await send(into)
  await send({ ...out, ...later('10:01') })
  expect(await saved()).toEqual([])
  expect(await transfers()).toEqual([topUp])
})

test('a mail about a transfer that is already noted adds nothing', async () => {
  await send({ ...out, source: 'note', direction: 'transfer', to_account_id: WALLET })
  await send(out)
  await send(into)
  expect(await saved()).toEqual([])
  expect(await transfers()).toEqual([topUp])
})

describe('when it is not certain', () => {
  test('a strange name asks, and yes makes it a transfer', async () => {
    await send({ ...out, merchant: 'ORANG CONTOH' })
    const answer = await send({ ...unnamed, ...later('10:05') })
    expect(answer.reason).toBe('possible_transfer')
    await review(answer, 'same')
    expect(await saved()).toEqual([])
    expect(await transfers()).toEqual([topUp])
  })

  test('no keeps both as they were', async () => {
    await send({ ...out, merchant: 'ORANG CONTOH' })
    await review(await send({ ...unnamed, ...later('10:05') }), 'separate')
    expect((await saved()).map(({ type }) => type)).toEqual(['pengeluaran', 'pemasukan'])
    expect(await transfers()).toBeNull()
  })

  test('the difference is saved as a fee', async () => {
    await send({ ...out, amount: 202_500 })
    await send({ ...into, ...later('10:02') })
    expect(await saved()).toEqual([
      { type: 'pengeluaran', category: 'Biaya admin', amount: 2_500 },
    ])
    expect(await transfers()).toEqual([topUp])
  })
})

test('undoing a transfer that two mails made keeps it until both are undone', async () => {
  const first = await send(out)
  const second = await send({ ...into, ...later('10:02') })
  await db.run('select undo_money_entry($1)', [first.entry_id])
  expect(await transfers()).toEqual([topUp])
  await db.run('select undo_money_entry($1)', [second.entry_id])
  expect(await transfers()).toBeNull()
})
