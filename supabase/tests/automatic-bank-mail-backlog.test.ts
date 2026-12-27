import { afterAll, beforeAll, expect, test } from 'vitest'
import { DENNY, openDatabase, type TestDatabase } from './database'

const MIGRATION = '20261227210000_automatic_bank_mail.sql'

const mail = (key: string, merchant: string) => `
  with spent as (
    insert into transactions (type, amount, category, description, recorded_by)
    values ('pengeluaran', 15000, 'Belum dipilih', '${merchant}', '${DENNY}')
    returning id
  )
  insert into money_entries (
    source, source_key, person_id, direction, amount, merchant, occurred_at,
    status, reason, transaction_id, origin_id
  )
  select 'email', '${key}', '${DENNY}', 'out', 15000, '${merchant}', now(),
    'needs_review', 'category', spent.id, mail_origins.id
  from spent, mail_origins;`

let db: TestDatabase

beforeAll(async () => {
  db = await openDatabase([], {
    [MIGRATION]: `
      insert into mail_origins (bank, mailbox, person_id)
      values ('Contoh', repeat('a', 64), '${DENNY}');
      ${mail('first', 'RISOLES CONTOH')}
      ${mail('second', 'ISI SALDO CONTOH')}`,
  })
})

afterAll(() => db.close())

test('saves what was waiting and still asks about their own money', async () => {
  const waiting = await db.value(
    `select jsonb_agg(jsonb_build_object(
       'merchant', e.merchant, 'status', e.status, 'category', t.category,
       'account', a.name, 'known', a.is_balance_known, 'guessed', e.is_category_guessed
     ) order by e.source_key)
     from money_entries e
     join transactions t on t.id = e.transaction_id
     join accounts a on a.id = e.account_id and a.id = t.account_id`,
  )
  expect(waiting).toEqual([
    {
      merchant: 'RISOLES CONTOH',
      status: 'recorded',
      category: 'Jajan',
      account: 'Contoh',
      known: false,
      guessed: true,
    },
    {
      merchant: 'ISI SALDO CONTOH',
      status: 'needs_review',
      category: 'Belum dipilih',
      account: 'Contoh',
      known: false,
      guessed: false,
    },
  ])
})
