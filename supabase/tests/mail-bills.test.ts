import { expect, test } from 'vitest'
import {
  answer,
  bill,
  dayFromNow,
  db,
  deliver,
  digest,
  items,
  monthOf,
  openItemDatabase,
  reminders,
} from './mail-item-steps'

openItemDatabase()

test('a bill becomes one reminder that rings on its last day, however often it is mailed', async () => {
  const told_at = await deliver({ items: [bill()] })
  await deliver({ told_at, items: [bill()] })
  await deliver({ items: [bill({ amount: 260_000 })] })
  expect(await items()).toMatchObject([{ status: 'open', amount: 260_000 }])
  const [reminder, ...others] = await reminders()
  expect(others).toEqual([])
  expect(reminder).toMatchObject({
    title: 'Bayar Internet Contoh',
    category: 'tagihan',
    is_urgent: true,
    is_active: true,
  })
  expect(new Date(reminder?.start_at ?? '')).toEqual(
    new Date(`${dayFromNow(5)}T08:00:00+07:00`),
  )
})

test('a new bill does not also send a push about a new reminder', async () => {
  await deliver({ items: [bill()] })
  await db.run('reset role')
  expect(await db.value('select count(*)::int from push_events')).toBe(0)
})

test('a paid bill stops its reminder, and later letters do not open it again', async () => {
  await deliver({ items: [bill()] })
  await deliver({ items: [bill({ state: 'done', period: null, day: null })] })
  await deliver({ items: [bill({ day: null })] })
  expect(await items()).toMatchObject([{ status: 'done' }])
  expect(await reminders()).toMatchObject([{ is_active: false }])
})

test('two receipts for one payment do not close the next bill', async () => {
  const later = dayFromNow(35)
  await deliver({ items: [bill()] })
  await deliver({ items: [bill({ period: monthOf(later), day: later })] })
  const paid = bill({ state: 'done', period: null, day: null })
  await deliver({ items: [paid] })
  await deliver({ items: [paid] })
  expect((await items()).map(({ status }) => status)).toEqual(['done', 'open'])
})

test('two contracts with one company stay two bills', async () => {
  const [first, second] = [await digest('one'), await digest('two')]
  await deliver({ items: [bill({ customer: first }), bill({ customer: second })] })
  await deliver({ items: [bill({ customer: second, state: 'done' })] })
  expect((await items()).map(({ status }) => status).sort()).toEqual(['done', 'open'])
})

test('a paid instalment gives the next one as a guess, until a mail says the day', async () => {
  const instalment = bill({ label: 'Cicilan Contoh', repeats: true })
  await deliver({ items: [{ ...instalment, state: 'done' }] })
  const [, next] = await items()
  expect(next).toMatchObject({ status: 'open', is_estimated: true, amount: 250_000 })
  expect(await reminders()).toMatchObject([
    { is_active: true, description: expect.stringContaining('perkiraan') },
  ])
  const day = dayFromNow(40)
  await deliver({ items: [{ ...instalment, period: next?.period, day }] })
  expect((await items())[1]).toMatchObject({ is_estimated: false, day })
})

test('one undo of a guess stops the guessing', async () => {
  const instalment = bill({ label: 'Cicilan Contoh', repeats: true, state: 'done' })
  await deliver({ items: [instalment] })
  const [, next] = await items()
  await answer(next?.id, 'removed')
  const later = dayFromNow(65)
  await deliver({ items: [{ ...instalment, period: monthOf(later), day: later }] })
  expect((await items()).filter(({ status }) => status === 'open')).toEqual([])
  expect((await reminders()).filter(({ is_active }) => is_active)).toEqual([])
})

test('paid by hand counts like a receipt, and can be taken back', async () => {
  await deliver({ items: [bill()] })
  const [own] = await items()
  await answer(own?.id, 'done')
  expect(await reminders()).toMatchObject([{ is_active: false }])
  await answer(own?.id, 'open')
  expect(await reminders()).toMatchObject([{ is_active: true }])
})

test('a removed bill stays away, from both sides', async () => {
  await deliver({ items: [bill()] })
  await db.run('update reminders set is_active = false')
  expect(await items()).toMatchObject([{ status: 'removed' }])
  await deliver({ items: [bill({ amount: 1 })] })
  expect(await reminders()).toMatchObject([{ is_active: false }])
  const [own] = await items()
  await answer(own?.id, 'open')
  await db.run('delete from reminders')
  expect(await items()).toMatchObject([{ status: 'removed', reminder_id: null }])
})

test('a subscription only informs, and ends when it is cancelled', async () => {
  const label = 'Musik Contoh'
  await deliver({ items: [bill({ label, isAutomatic: true })] })
  expect(await reminders()).toMatchObject([
    { title: 'Musik Contoh diperpanjang otomatis', is_urgent: false },
  ])
  await deliver({ items: [{ kind: 'bill', state: 'cancelled', label }] })
  expect(await items()).toMatchObject([{ status: 'cancelled' }])
  expect(await reminders()).toMatchObject([{ is_active: false }])
})

test('a notice without a day asks once, and the answer makes the reminder', async () => {
  const notice = bill({ label: 'Pajak kendaraan', day: null, choices: [] })
  await deliver({ items: [notice] })
  expect(await items()).toMatchObject([{ status: 'asking' }])
  expect(await reminders()).toEqual([])
  const [own] = await items()
  await answer(own?.id, 'open', dayFromNow(9))
  expect(await reminders()).toMatchObject([{ title: 'Bayar Pajak kendaraan' }])
  await deliver({ items: [notice] })
  expect(await items()).toMatchObject([{ status: 'open', day: dayFromNow(9) }])
})
