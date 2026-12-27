import { beforeEach, describe, expect, test } from 'vitest'
import { arrive, knowTheAccounts, newest, openMailDatabase } from './bank-mail-steps'
import { STRANGER } from './database'
import { BANK, review, saved, transfers, WALLET } from './money-entry-steps'
import { db } from './money-plan-steps'

openMailDatabase()

describe('who may send', () => {
  test('nothing is saved without the key', async () => {
    await expect(arrive({}, 'first', 'guess')).rejects.toThrow('not_allowed')
  })

  test.each(['authenticated', 'anon'])(
    '%s cannot read or renew the key',
    async (role) => {
      await db.run('reset role')
      await db.run(`set local role ${role}`)
      await expect(db.run('select * from mail_keys')).rejects.toThrow('permission denied')
    },
  )

  test('a new key stops the old one', async () => {
    await db.run('reset role')
    await db.run('select renew_mail_key()')
    await expect(arrive()).rejects.toThrow('not_allowed')
  })

  test('a stranger who can sign in sees no origins', async () => {
    await arrive()
    await db.as(STRANGER)
    expect(await db.value('select count(*)::int from mail_origins')).toBe(0)
  })
})

describe('a mail from the bank', () => {
  test('is counted at once, also when it asks what it was', async () => {
    await arrive({ merchant: 'ISI SALDO CONTOH' })
    expect(await saved()).toEqual([
      { type: 'pengeluaran', category: 'Belum dipilih', amount: 50_000 },
    ])
    expect(await newest()).toMatchObject({ status: 'needs_review', reason: 'category' })
  })

  test('arriving twice is saved once', async () => {
    const mail = await arrive()
    await arrive({ message: mail.message })
    expect(await saved()).toHaveLength(1)
  })

  test('one answer teaches what the other party is', async () => {
    await arrive({ merchant: 'ISI SALDO CONTOH 12' })
    await review({ entry_id: (await newest()).id } as never, 'save', {
      category: 'Belanja',
      remember: true,
    })
    await arrive({ merchant: 'ISI SALDO CONTOH 99', amount: 70_000 })
    expect(await newest()).toMatchObject({
      status: 'recorded',
      is_category_guessed: false,
    })
    expect(await saved()).toContainEqual({
      type: 'pengeluaran',
      category: 'Belanja',
      amount: 70_000,
    })
  })

  test('that cannot be read is only counted', async () => {
    await arrive({ unread: true })
    await arrive({ unread: true })
    expect(await saved()).toEqual([])
    expect(await db.value('select unread_count from mail_origins')).toBe(2)
  })

  test('with an impossible date counts for today', async () => {
    await arrive({ occurred_at: '2020-01-01T00:00:00Z' })
    expect(
      await db.value(
        "select transaction_date = (now() at time zone 'Asia/Jakarta')::date from transactions",
      ),
    ).toBe(true)
  })
})

describe('money between our own accounts', () => {
  beforeEach(knowTheAccounts)

  test('is one transfer when both banks write', async () => {
    await arrive({ merchant: 'WULAN CONTOH' }, 'first')
    await arrive({ merchant: 'DENNY CONTOH', direction: 'in' }, 'second')
    expect(await saved()).toEqual([])
    expect(await transfers()).toEqual([{ from: BANK, to: WALLET, amount: 50_000 }])
  })

  test('is learned from one answer when only one side writes', async () => {
    await arrive({ merchant: 'ISI SALDO CONTOH 0812' })
    await db.run('select review_as_transfer($1, null, $2, true)', [
      (await newest()).id,
      WALLET,
    ])
    await arrive({ merchant: 'ISI SALDO CONTOH 0899', amount: 20_000 })
    expect(await saved()).toEqual([])
    expect(await transfers()).toEqual([
      { from: BANK, to: WALLET, amount: 50_000 },
      { from: BANK, to: WALLET, amount: 20_000 },
    ])
  })

  test('cash from a machine moves to the only cash account', async () => {
    await arrive({ merchant: 'Tarik Tunai', is_cash: true })
    expect(await saved()).toHaveLength(1)
    const cash = await db.value<string>(
      "insert into accounts (name, type, created_by) values ('Tunai', 'cash', auth.uid()) returning id",
    )
    await arrive({ merchant: 'Tarik Tunai', is_cash: true, amount: 300_000 })
    expect(await transfers()).toEqual([{ from: BANK, to: cash, amount: 300_000 }])
    await arrive({ merchant: 'Setor Tunai', is_cash: true, direction: 'in' })
    expect(await transfers()).toContainEqual({ from: cash, to: BANK, amount: 50_000 })
  })

  test('refuses a transfer to the same account', async () => {
    await arrive({ merchant: 'ISI SALDO CONTOH' })
    await expect(
      db.run('select review_as_transfer($1, null, $2)', [(await newest()).id, BANK]),
    ).rejects.toThrow('transfer_same_account')
  })
})
