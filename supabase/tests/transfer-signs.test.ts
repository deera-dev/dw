import { beforeEach, describe, expect, test } from 'vitest'
import { arrive, knowTheAccounts, newest, openMailDatabase } from './bank-mail-steps'
import { BANK, saved, transfers, WALLET } from './money-entry-steps'
import { db } from './money-plan-steps'

openMailDatabase()
beforeEach(knowTheAccounts)

const ago = (minutes: number) => new Date(Date.now() - minutes * 60_000).toISOString()

const pay = (merchant: string | null, patch = {}) =>
  arrive({ merchant, ...patch }, 'first')
const receive = (merchant: string | null, patch = {}) =>
  arrive({ merchant, direction: 'in', ...patch }, 'second')

const both = [
  { type: 'pengeluaran', amount: 50_000 },
  { type: 'pemasukan', amount: 50_000 },
]

describe('the same amount alone', () => {
  test('never makes a transfer, both are counted and it asks once', async () => {
    await pay('ORANG CONTOH')
    await receive('KAWAN CONTOH')
    expect(await transfers()).toBeNull()
    expect(await saved()).toMatchObject(both)
    expect(await newest()).toMatchObject({ reason: 'possible_transfer' })
  })

  test('is not asked again about somebody they called someone else', async () => {
    await pay('ORANG CONTOH')
    await receive('KAWAN CONTOH')
    await db.run("select review_money_entry($1, 'separate')", [(await newest()).id])
    expect(await newest()).toMatchObject({ status: 'recorded' })
    expect(await saved()).toMatchObject(both)
    await pay('WULAN CONTOH', { amount: 70_000 })
    await receive('KAWAN CONTOH', { amount: 70_000 })
    expect(await newest()).toMatchObject({ status: 'recorded' })
    expect(await transfers()).toBeNull()
  })

  test('is not asked when the money went to a shop', async () => {
    await pay('WARUNG CONTOH')
    await receive('KAWAN CONTOH')
    expect(await newest()).toMatchObject({ status: 'recorded' })
    expect(await saved()).toMatchObject(both)
  })

  test('is not asked when it was hours apart and nobody is known', async () => {
    await pay('ORANG CONTOH', { occurred_at: ago(120) })
    await receive('KAWAN CONTOH')
    expect(await newest()).toMatchObject({ status: 'recorded' })
  })

  test('is asked when one side is their own and the other has a strange name', async () => {
    await pay('WULAN CONTOH')
    await receive('KAWAN CONTOH')
    expect(await transfers()).toBeNull()
    expect(await newest()).toMatchObject({ reason: 'possible_transfer' })
  })
})

describe('a second sign', () => {
  test.each([
    ['WULAN CONTOH', 'DENNY CONTOH'],
    ['ISI SALDO CONTOH', null],
    ['WULAN CONTOH', 'TRANSFER MASUK'],
    [null, 'DENNY CONTOH'],
  ])('%s and %s make a transfer', async (to, from) => {
    await pay(to)
    await receive(from)
    expect(await transfers()).toEqual([{ from: BANK, to: WALLET, amount: 50_000 }])
    expect(await saved()).toEqual([])
  })

  test('is learned from one yes', async () => {
    await pay('NAMA PANJANG')
    await receive('NAMA LENGKAP')
    await db.run("select review_money_entry($1, 'same')", [(await newest()).id])
    expect(await saved()).toEqual([])
    await pay('NAMA PANJANG', { amount: 80_000 })
    await receive('NAMA LENGKAP', { amount: 80_000 })
    expect(await transfers()).toHaveLength(2)
    expect(await saved()).toEqual([])
  })
})

describe('a transfer that is already there', () => {
  beforeEach(async () => {
    await pay('ISI SALDO CONTOH', { occurred_at: ago(60) })
    await db.run('select review_as_transfer($1, null, $2, true)', [
      (await newest()).id,
      WALLET,
    ])
  })

  test('does not swallow money from somebody else that day', async () => {
    await receive('KAWAN CONTOH')
    expect(await saved()).toMatchObject([{ type: 'pemasukan', amount: 50_000 }])
  })

  test('takes the mail of the other bank', async () => {
    await receive('DENNY CONTOH')
    expect(await saved()).toEqual([])
    expect(await transfers()).toHaveLength(1)
  })
})

test('a name that says nothing is never learned', async () => {
  await pay('TRANSFER DANA')
  await db.run('select review_as_transfer($1, null, $2, true)', [
    (await newest()).id,
    WALLET,
  ])
  expect(await db.value('select count(*)::int from transfer_rules')).toBe(0)
  await pay('TRANSFER DANA', { amount: 90_000 })
  expect(await transfers()).toHaveLength(1)
  expect(await saved()).toHaveLength(1)
})
