import { beforeEach, expect, test } from 'vitest'
import {
  arrive,
  type Entry,
  knowTheAccounts,
  newest,
  openMailDatabase,
} from './bank-mail-steps'
import { DENNY, WULAN } from './database'
import { send, WALLET } from './money-entry-steps'
import { addPocket, allocate, db, start } from './money-plan-steps'
import { addBothPhones, noticesFor, readFacts } from './notification-steps'

openMailDatabase(['daily-schema.sql'])
beforeEach(async () => {
  await knowTheAccounts()
  await addBothPhones(db)
})

async function tellBoth() {
  const facts = await readFacts(db)
  return [noticesFor(DENNY, facts), noticesFor(WULAN, facts)]
}

test('a bank mail that is clear is told to both', async () => {
  await arrive({ merchant: 'KOPI CONTOH' })
  expect(await newest()).toMatchObject({ status: 'recorded' })
  const notices = ['Uang keluar Rp50.000: KOPI CONTOH']
  expect(await tellBoth()).toEqual([notices, notices])
})

test('a bank mail that is not clear only asks', async () => {
  await arrive({ merchant: null })
  expect(await newest()).toMatchObject({ status: 'needs_review', reason: 'category' })
  const notices = ['Yang ini masuk ke mana?: Rp50.000']
  expect(await tellBoth()).toEqual([notices, notices])
})

test('a possible double asks, and is quiet once it is answered', async () => {
  await arrive({ merchant: 'KOPI CONTOH' })
  await db.as(DENNY)
  await send({ source: 'note', account_id: WALLET, occurred_at: new Date() })
  const doubtful = await db.value<Entry>(
    "select to_jsonb(e) from money_entries e where status = 'needs_review'",
  )
  expect(doubtful).toMatchObject({ reason: 'possible_double' })
  const [, wulan] = await tellBoth()
  expect(wulan?.[0]).toContain('Yang ini masuk ke mana?')
  await db.as(WULAN)
  await db.run("select review_money_entry($1, 'same')", [doubtful.id])
  const [, after] = await tellBoth()
  expect(after).toEqual(['Uang keluar Rp50.000: KOPI CONTOH'])
})

test('a possible transfer asks once and does not call it income', async () => {
  const before = new Date(Date.now() - 25 * 60_000).toISOString()
  await arrive({ merchant: 'WULAN CONTOH', occurred_at: before }, 'first')
  await arrive({ merchant: 'KAWAN CONTOH', direction: 'in' }, 'second')
  expect(await newest()).toMatchObject({ reason: 'possible_transfer' })
  const [denny] = await tellBoth()
  expect(denny).toHaveLength(1)
  expect(denny?.[0]).toContain('Yang ini masuk ke mana?: KAWAN CONTOH, Rp50.000')
  expect(denny?.[0]).not.toContain('Uang masuk')
})

test('what one of them writes is told to the other', async () => {
  await db.as(DENNY)
  await send({
    source: 'manual',
    note: 'Makan',
    category: 'Makan',
    occurred_at: new Date(),
  })
  expect(await tellBoth()).toEqual([[], ['Uang keluar Rp50.000: Makan']])
})

test('money between their own accounts is told as moved', async () => {
  const mail = { merchant: 'WULAN CONTOH' }
  await arrive(mail, 'first')
  await arrive({ ...mail, merchant: 'DENNY CONTOH', direction: 'in' }, 'second')
  const notices = ['Pindah uang Rp50.000: Bank ke Dompet']
  expect(await tellBoth()).toEqual([notices, notices])
})

const noon = (date: string) => new Date(`${date}T12:00:00+07:00`)

async function readPockets(date: string) {
  await db.run('reset role')
  return db.value<Awaited<ReturnType<typeof readFacts>>>('select push_facts($1)', [
    noon(date),
  ])
}

test('a pocket is told when it is nearly spent and when it is empty', async () => {
  await start({ firstMonth: '2026-12-01' })
  const pocket = await addPocket('Jajan')
  await allocate('2026-12-01', { [pocket]: 100_000 })
  const spend = (amount: number) =>
    send({ source: 'manual', amount, category: 'Jajan', source_key: `jajan-${amount}` })
  const titles = async () =>
    noticesFor(
      WULAN,
      { ...(await readPockets('2026-12-10')), events: [] },
      noon('2026-12-10'),
    )
  await spend(70_000)
  expect(await titles()).toEqual([])
  await db.as(DENNY)
  await spend(15_000)
  expect(await titles()).toEqual(['Uang Jajan tinggal dikit: Sisanya ada di Rencana.'])
  await db.as(DENNY)
  await spend(20_000)
  expect(await titles()).toEqual(['Hsss, uang Jajan habis: Bisa ditutup dari pos lain.'])
})

test('a bill is told three days before, also into the next month, until it is paid', async () => {
  await start({ firstMonth: '2026-12-01' })
  await addPocket('Listrik', { kind: 'bill', dueDay: 2 })
  const titles = async (date: string) => {
    const facts = { ...(await readPockets(date)), events: [] }
    return noticesFor(WULAN, facts, noon(date)).map((notice) => notice.split(':')[0])
  }
  expect(await titles('2026-12-29')).toEqual([])
  expect(await titles('2026-12-30')).toEqual(['Listrik jatuh tempo 3 hari lagi'])
  expect(await titles('2027-01-02')).toEqual(['Listrik jatuh tempo hari ini'])
  await db.as(DENNY)
  await send({
    source: 'manual',
    category: 'Listrik',
    occurred_at: '2027-01-01T10:00:00+07:00',
  })
  expect(await titles('2027-01-02')).toEqual([])
})
