import { describe, expect, test } from 'vitest'
import { STRANGER } from './database'
import {
  BANK,
  openEntryDatabase,
  review,
  saved,
  send,
  typeByHand,
  WALLET,
} from './money-entry-steps'
import { addPocket, db } from './money-plan-steps'

openEntryDatabase()

test('an entry with a category is saved in the pocket of that category', async () => {
  const pocket = await addPocket('Motor', { categories: ['Bensin'] })
  const answer = await send({ source: 'note', note: 'bensin', category: 'Bensin' })
  expect(answer).toMatchObject({
    status: 'recorded',
    category: 'Bensin',
    pocket_id: pocket,
  })
  expect(await saved()).toEqual([
    { type: 'pengeluaran', category: 'Bensin', amount: 50_000 },
  ])
})

test('sending the same entry again changes nothing', async () => {
  const first = await send({ source_key: 'mail-1', category: 'Bensin' })
  expect(await send({ source_key: 'mail-1', category: 'Bensin' })).toEqual(first)
  expect(await saved()).toHaveLength(1)
})

test('an entry just after midnight in Jakarta falls on that day', async () => {
  await send({ category: 'Bensin', occurred_at: '2026-12-10T17:30:00Z' })
  expect(await db.value('select transaction_date::text from transactions')).toBe(
    '2026-12-11',
  )
})

describe('without a category', () => {
  const note = { source: 'note', merchant: null }

  test('it counts as spent and waits for one', async () => {
    const answer = await send({ ...note, note: 'TOKO SINAR 0123' })
    expect(answer).toMatchObject({ status: 'needs_review', reason: 'category' })
    expect(await saved()).toMatchObject([{ category: 'Belum dipilih' }])
    const done = await review(answer, 'save', { category: 'Belanja', remember: true })
    expect(done).toMatchObject({ status: 'recorded', category: 'Belanja' })
    expect(await send({ ...note, note: 'Toko Sinar 0999', amount: 7_000 })).toMatchObject(
      { status: 'recorded', category: 'Belanja' },
    )
  })

  test('the answer is not learned unless it was asked to be', async () => {
    const answer = await send({ ...note, note: 'Toko Sinar' })
    await review(answer, 'save', { category: 'Belanja' })
    expect(await send({ ...note, note: 'Toko Sinar', amount: 7_000 })).toMatchObject({
      reason: 'category',
    })
  })

  test('a word in the note is learned when no shop was named', async () => {
    await send({ ...note, note: 'Parkir', category: 'Motor', remember: true })
    expect(
      await send({ ...note, note: 'parkir mal 2 jam', amount: 9_000 }),
    ).toMatchObject({ status: 'recorded', category: 'Motor' })
    expect(await send({ ...note, note: 'parkiran', amount: 8_000 })).toMatchObject({
      reason: 'category',
    })
  })
})

test('an unknown account is asked for', async () => {
  const answer = await send({ account_id: null, category: 'Bensin' })
  expect(answer).toMatchObject({ status: 'needs_review', reason: 'account' })
  await review(answer, 'save', { category: 'Bensin', account: WALLET })
  expect(await db.value('select account_id from transactions')).toBe(WALLET)
})

describe('doubles', () => {
  test('a bank mail joins what was already typed by hand', async () => {
    const typed = await typeByHand('Bensin', 50_000)
    expect(await send()).toMatchObject({
      status: 'merged',
      transaction_id: typed,
      category: 'Bensin',
    })
    expect(await saved()).toHaveLength(1)
  })

  test('a mail and an alert about one payment are one transaction', async () => {
    await send()
    expect(
      await send({ source: 'notification', occurred_at: '2026-12-10T10:04:00+07:00' }),
    ).toMatchObject({ status: 'merged' })
    expect(
      await send({ source: 'notification', occurred_at: '2026-12-10T14:00:00+07:00' }),
    ).toMatchObject({ status: 'needs_review' })
    expect(await saved()).toHaveLength(2)
  })

  test('two payments from the same source stay two', async () => {
    await send({ category: 'Parkir' })
    await send({ category: 'Parkir', occurred_at: '2026-12-10T10:01:00+07:00' })
    expect(await saved()).toHaveLength(2)
  })

  test('a note gives its category to the mail that had none', async () => {
    const mail = await send()
    await send({ source: 'note', note: 'bensin', category: 'Bensin' })
    expect(await saved()).toMatchObject([{ category: 'Bensin' }])
    expect(
      await db.value('select status from money_entries where id = $1', [mail.entry_id]),
    ).toBe('recorded')
  })

  test('the same amount from another account asks first', async () => {
    const typed = await typeByHand('Bensin', 50_000, WALLET)
    const answer = await send()
    expect(answer).toMatchObject({ reason: 'possible_double', transaction_id: null })
    expect(await saved()).toHaveLength(1)
    expect(await review(answer, 'same')).toMatchObject({ transaction_id: typed })
    expect(await saved()).toHaveLength(1)
  })

  test('answering that they are two saves the second one', async () => {
    await typeByHand('Bensin', 50_000, WALLET)
    const answer = await review(await send(), 'separate')
    expect(answer).toMatchObject({ status: 'needs_review', reason: 'category' })
    expect(await saved()).toHaveLength(2)
  })
})

test('undo takes back only what the entry made', async () => {
  const typed = await typeByHand('Bensin', 50_000)
  const merged = await send()
  const own = await send({ category: 'Belanja', amount: 9_000 })
  await db.run('select undo_money_entry($1)', [merged.entry_id])
  await db.run('select undo_money_entry($1)', [own.entry_id])
  expect(await db.value('select id from transactions')).toBe(typed)
  expect(await saved()).toHaveLength(1)
})

test('someone who is not in the household cannot record', async () => {
  await db.as(STRANGER)
  await expect(send({ category: 'Bensin', account_id: BANK })).rejects.toThrow(
    'not_allowed',
  )
})
