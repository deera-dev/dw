import { describe, expect, test } from 'vitest'
import { BANK, openEntryDatabase, saved, send, WALLET } from './money-entry-steps'

openEntryDatabase()

const photo = (patch = {}) =>
  send({
    source: 'statement',
    category: 'Belanja',
    occurred_at: '2026-12-10T12:00:00+07:00',
    ...patch,
  })

const mail = (patch = {}) => send({ occurred_at: '2026-12-10T10:00:00+07:00', ...patch })

const once = [{ type: 'pengeluaran', category: 'Belanja', amount: 50_000 }]

describe('a photo and a bank mail of the same purchase', () => {
  test('the mail joins the photo that came first', async () => {
    await photo()
    expect(await mail()).toMatchObject({ status: 'merged' })
    expect(await saved()).toEqual(once)
  })

  test('the photo fills in the category the mail did not know', async () => {
    expect(await mail()).toMatchObject({ status: 'needs_review', reason: 'category' })
    expect(await photo()).toMatchObject({ status: 'merged' })
    expect(await saved()).toEqual(once)
  })

  test.each([null, WALLET])(
    'asks first and counts once when the account differs, %s',
    async (account) => {
      await photo({ account_id: account })
      expect(await mail({ category: 'Belanja' })).toMatchObject({
        status: 'needs_review',
        reason: 'possible_double',
      })
      expect(await saved()).toEqual(once)
    },
  )

  test('two equal purchases on one day stay two', async () => {
    await photo()
    await photo()
    await mail()
    await mail({ occurred_at: '2026-12-10T15:00:00+07:00' })
    expect(await saved()).toEqual([...once, ...once])
  })

  test('another day or another amount is another purchase', async () => {
    await photo()
    await mail({ occurred_at: '2026-12-11T10:00:00+07:00' })
    await mail({ amount: 52_500, account_id: BANK })
    expect(await saved()).toHaveLength(3)
  })
})
