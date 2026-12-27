import { beforeEach, describe, expect, test } from 'vitest'
import { DENNY, STRANGER } from '../../../supabase/tests/database'
import {
  BANK,
  openEntryDatabase,
  review,
  saved,
  transfers,
  WALLET,
} from '../../../supabase/tests/money-entry-steps'
import { db } from '../../../supabase/tests/money-plan-steps'

type Entry = {
  id: string
  status: string
  reason: string | null
  account_id: string | null
}

openEntryDatabase(['proposals/bank-mail/migrations/20261227160000_bank_mail.sql'])

let key = ''
let mails = 0
let last = ''

const digest = (text: string) =>
  db.value<string>("select encode(sha256(convert_to($1, 'UTF8')), 'hex')", [text])

async function arrive(patch: Record<string, unknown> = {}, mailbox = 'first', own = key) {
  mails += 1
  const mail = {
    bank: 'Bank Contoh',
    mailbox: await digest(mailbox),
    message: await digest(`mail-${mails}`),
    direction: 'out',
    amount: 50_000,
    merchant: 'TOKO CONTOH 12',
    is_cash: false,
    occurred_at: new Date().toISOString(),
    ...patch,
  }
  last = mail.message
  await db.run('reset role')
  await db.run('set local role anon')
  await db.run('select record_bank_mail($1, $2)', [own, JSON.stringify(mail)])
  await db.as(DENNY)
  return mail
}

const newest = () =>
  db.value<Entry>('select to_jsonb(e) from money_entries e where source_key = $1', [last])

async function knowTheAccounts() {
  await db.run('reset role')
  for (const [mailbox, account] of [
    ['first', BANK],
    ['second', WALLET],
  ] as const) {
    await db.run(
      "insert into mail_origins (bank, mailbox, account_id, person_id) values ('Bank Contoh', $1, $2, $3)",
      [await digest(mailbox), account, DENNY],
    )
  }
  await db.as(DENNY)
}

beforeEach(async () => {
  await db.run('reset role')
  key = await db.value<string>('select renew_mail_key()')
  await db.as(DENNY)
})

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
  test('is counted at once and asks what it was', async () => {
    await arrive()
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

  test('the first answer teaches the account and the shop', async () => {
    await arrive()
    await arrive({ merchant: 'WARUNG LAIN' })
    const first = await db.value<string>(
      "select id from money_entries where merchant = 'TOKO CONTOH 12'",
    )
    await review({ entry_id: first } as never, 'save', {
      category: 'Belanja',
      account: BANK,
      remember: true,
    })
    expect(
      await db.value('select count(*)::int from transactions where account_id = $1', [
        BANK,
      ]),
    ).toBe(2)
    await arrive({ merchant: 'TOKO CONTOH 99', amount: 70_000 })
    expect(await newest()).toMatchObject({ status: 'recorded', account_id: BANK })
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
    await arrive({ merchant: 'ORANG CONTOH' }, 'first')
    await arrive({ merchant: 'ORANG LAIN', direction: 'in' }, 'second')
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
    await arrive()
    await expect(
      db.run('select review_as_transfer($1, null, $2)', [(await newest()).id, BANK]),
    ).rejects.toThrow('transfer_same_account')
  })
})
