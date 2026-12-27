import { describe, expect, test } from 'vitest'
import { arrive, newest, openMailDatabase } from './bank-mail-steps'
import { STRANGER } from './database'
import { BANK, WALLET } from './money-entry-steps'
import { db } from './money-plan-steps'

openMailDatabase()

type Account = { id: string; name: string; is_balance_known: boolean; balance: number }

const bank = 'Contoh'

const accounts = async () =>
  (await db.value<Account[]>(
    `select jsonb_agg(jsonb_build_object(
       'id', id, 'name', name, 'is_balance_known', is_balance_known,
       'balance', initial_balance
     ) order by created_at, name) from accounts where id not in ($1, $2)`,
    [BANK, WALLET],
  )) ?? []

const addAccount = (name: string, type = 'bank') =>
  db.value<string>(
    'insert into accounts (name, type, created_by) values ($1, $2, auth.uid()) returning id',
    [name, type],
  )

describe('the account of a bank that writes for the first time', () => {
  test('is made and named after the bank, with a balance still to be told', async () => {
    await arrive({ bank })
    await arrive({ bank, amount: 20_000 })
    const [made, ...others] = await accounts()
    expect(made).toMatchObject({ name: 'Contoh', is_balance_known: false })
    expect(others).toEqual([])
    expect(await newest()).toMatchObject({ status: 'recorded', account_id: made?.id })
  })

  test('is not made for a mail that could not be read', async () => {
    await arrive({ bank, unread: true })
    expect(await accounts()).toEqual([])
  })

  test('is the one that already carries the name of the bank', async () => {
    const own = await addAccount('Tabungan CONTOH')
    await arrive({ bank })
    expect(await newest()).toMatchObject({ account_id: own })
    expect(await accounts()).toHaveLength(1)
  })

  test.each([
    ['blu by BCA', 'BCA', 'blu'],
    ['BCA blu', 'BCA', 'blu'],
    ['Superbank dan BNI', 'BNI', 'Superbank'],
  ])('is not %s when %s writes, whoever writes first', async (name, one, other) => {
    const mixed = await addAccount(name)
    await arrive({ bank: one }, 'first')
    expect((await newest()).account_id).not.toBe(mixed)
    await arrive({ bank: other }, 'first')
    await arrive({ bank: one, amount: 20_000 }, 'second')
    expect((await newest()).account_id).not.toBe(mixed)
  })

  test.each([[['BCA', 'blu']], [['blu', 'BCA']]])(
    'blu keeps the account made for it, %s',
    async (banks) => {
      const own = await addAccount('blu by BCA')
      for (const name of banks) await arrive({ bank: name, merchant: `PT ${name}` })
      const used = await db.value(
        `select jsonb_object_agg(bank, account_id = $1) from mail_origins`,
        [own],
      )
      expect(used).toEqual({ blu: true, BCA: false })
    },
  )

  test('is not one that another bank already writes about', async () => {
    const own = await addAccount('Contoh')
    await arrive({ bank: 'Lain' })
    await db.run('update mail_origins set account_id = $1', [own])
    await arrive({ bank, amount: 20_000 })
    expect((await newest()).account_id).not.toBe(own)
  })

  test('is asked for when two could be meant', async () => {
    await addAccount('Contoh satu')
    await addAccount('Contoh dua')
    await arrive({ bank })
    expect(await newest()).toMatchObject({ status: 'needs_review', reason: 'account' })
    expect(await accounts()).toHaveLength(2)
  })

  test('is another one for the other mailbox, until told that it is the same', async () => {
    await arrive({ bank }, 'first')
    await arrive({ bank, merchant: 'WARUNG LAIN', amount: 20_000 }, 'second')
    const [first, second] = await accounts()
    expect([first?.name, second?.name]).toEqual(['Contoh', 'Contoh 2'])
    await db.run('update mail_origins set account_id = $1 where account_id = $2', [
      first?.id,
      second?.id,
    ])
    const moved = 'select count(*)::int from transactions where account_id = $1'
    expect(await db.value(moved, [first?.id])).toBe(2)
    expect(await newest()).toMatchObject({ account_id: first?.id })
  })
})

describe('the balance told once', () => {
  test('counts back over what was recorded since', async () => {
    await arrive({ bank })
    await arrive({ bank, direction: 'in', merchant: 'KANTOR LAIN', amount: 30_000 })
    const [made] = await accounts()
    await db.run(
      `insert into account_transfers (from_account_id, to_account_id, amount, transfer_date)
       values ($1, $2, 5000, current_date)`,
      [made?.id, WALLET],
    )
    await db.run('select set_account_balance($1, 100000)', [made?.id])
    expect(await accounts()).toMatchObject([{ is_balance_known: true, balance: 125_000 }])
  })

  test('is not for strangers', async () => {
    await arrive({ bank })
    const [made] = await accounts()
    await db.as(STRANGER)
    await expect(db.run('select set_account_balance($1, 1)', [made?.id])).rejects.toThrow(
      'account_not_found',
    )
  })
})
