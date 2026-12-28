import { beforeEach, describe, expect, test } from 'vitest'
import { arrive, knowTheAccounts, newest, openMailDatabase } from './bank-mail-steps'
import { STRANGER } from './database'
import { BANK, saved, send, transfers, WALLET } from './money-entry-steps'
import { db } from './money-plan-steps'

openMailDatabase()
beforeEach(knowTheAccounts)

const correct = async (direction: string | null = null) =>
  db.run('select correct_transfer((select id from account_transfers), $1)', [direction])

const rows = () =>
  db.value(
    `select jsonb_agg(jsonb_build_object(
       'type', type, 'account', account_id, 'amount', amount, 'about', description
     ) order by type) from transactions`,
  )

const paid = {
  type: 'pengeluaran',
  account: BANK,
  amount: 50_000,
  about: 'ORANG CONTOH',
}
const received = {
  type: 'pemasukan',
  account: WALLET,
  amount: 50_000,
  about: 'KAWAN CONTOH',
}

async function pairWrongly() {
  await arrive({ merchant: 'ORANG CONTOH' }, 'first')
  await arrive({ merchant: 'KAWAN CONTOH', direction: 'in' }, 'second')
  await db.run('reset role')
  await db.run(
    `select save_entry_transfer(
       (select e from money_entries e where direction = 'in'),
       (select e from money_entries e where direction = 'out')
     )`,
  )
  await arrive({ unread: true })
}

describe('two mails that were taken for one transfer', () => {
  beforeEach(pairWrongly)

  test('both come back as they were', async () => {
    expect(await saved()).toEqual([])
    await correct()
    expect(await transfers()).toBeNull()
    expect(await rows()).toEqual([received, paid])
    expect(
      await db.value(
        'select jsonb_agg(reason order by direction) from money_entries where transfer_id is null',
      ),
    ).toEqual([null, 'category'])
  })

  test('it does not happen again with them', async () => {
    await correct()
    await arrive({ merchant: 'ORANG CONTOH', amount: 90_000 }, 'first')
    await arrive({ merchant: 'KAWAN CONTOH', amount: 90_000, direction: 'in' }, 'second')
    expect(await newest()).toMatchObject({ status: 'recorded', reason: null })
    expect(await transfers()).toBeNull()
  })

  test('a stranger cannot do it', async () => {
    await db.as(STRANGER)
    await expect(correct()).rejects.toThrow('not_allowed')
  })
})

test('a wrong answer goes together with the transfer it made', async () => {
  await db.run('reset role')
  await db.run(
    "insert into known_parties (match_key, is_own) values ('kawan contoh', true)",
  )
  await arrive({ merchant: 'KAWAN CONTOH', direction: 'in', amount: 60_000 }, 'second')
  expect(await transfers()).toMatchObject([{ to: WALLET, amount: 60_000 }])
  await correct()
  await arrive({ merchant: 'KAWAN CONTOH', direction: 'in', amount: 70_000 }, 'second')
  expect(await transfers()).toBeNull()
  expect(await saved()).toHaveLength(2)
})

test('a fee that came with the transfer is not counted twice', async () => {
  await send({ amount: 52_500, merchant: 'WULAN CONTOH' })
  await send({ account_id: WALLET, direction: 'in', merchant: 'DENNY CONTOH' })
  expect(await saved()).toMatchObject([{ category: 'Biaya admin', amount: 2_500 }])
  await correct()
  expect((await saved()).map(({ amount }) => amount).sort()).toEqual([50_000, 52_500])
})

describe('a transfer without mails', () => {
  beforeEach(async () => {
    await send({ source: 'note', direction: 'transfer', to_account_id: WALLET })
  })

  test.each([
    ['in', 'pemasukan', WALLET],
    ['out', 'pengeluaran', BANK],
  ])('becomes money that went %s', async (direction, type, account) => {
    await correct(direction)
    expect(await rows()).toMatchObject([{ type, account, amount: 50_000 }])
    expect(await transfers()).toBeNull()
    await db.run('select undo_money_entry((select id from money_entries))')
    expect(await saved()).toEqual([])
  })

  test('needs to be told which', async () => {
    await expect(correct()).rejects.toThrow('direction_missing')
  })
})
