import { beforeEach, describe, expect, test } from 'vitest'
import { arrive, knowTheAccounts, newest, openMailDatabase } from './bank-mail-steps'
import { DENNY, STRANGER } from './database'
import { db } from './money-plan-steps'

openMailDatabase()
beforeEach(knowTheAccounts)

const UNKNOWN = 'SERIBU LENTERA 12 - JAKARTA'
const KEY = 'seribu lentera jakarta'

type Claim = { shops: { key: string; name: string }[]; categories: string[] }

async function asServer<Value>(sql: string, params: unknown[] = []) {
  await db.run('reset role')
  await db.run('set local role service_role')
  const value = await db.value<Value>(sql, params)
  await db.as(DENNY)
  return value
}
const claim = () => asServer<Claim>('select claim_shops()')
const answer = (category: string | null, key = KEY) =>
  asServer('select save_shop_categories($1)', [JSON.stringify([{ key, category }])])
let newestTransaction = ''
const recorded = () =>
  db.value<string>('select category from transactions where id = $1', [newestTransaction])

async function buy(merchant: string, amount = 50_000) {
  await arrive({ merchant, amount })
  const entry = await newest()
  newestTransaction = await db.value(
    'select transaction_id from money_entries where id = $1',
    [entry.id],
  )
  return entry
}

describe('a shop that DW does not know', () => {
  test('is saved at once and only its name goes out', async () => {
    expect(await buy(UNKNOWN)).toMatchObject({
      status: 'recorded',
      category: 'Lainnya',
      is_category_guessed: true,
    })
    const { shops, categories } = await claim()
    expect(shops).toEqual([{ key: KEY, name: KEY }])
    expect(categories).toContain('Hiburan')
    expect(categories).not.toContain('Lainnya')
  })

  test('is offered the name they already use, not a second one like it', async () => {
    await buy('GRAB CONTOH')
    await db.run("update transactions set category = 'Transportasi'")
    await buy(UNKNOWN)
    const { categories } = await claim()
    expect(categories).toContain('Transportasi')
    expect(categories).not.toContain('Transport')
    expect(new Set(categories).size).toBe(categories.length)
  })

  test('gets the answer, and so does the next purchase, without asking again', async () => {
    await buy(UNKNOWN)
    await claim()
    await answer('Hiburan')
    expect(await recorded()).toBe('Hiburan')
    expect(await newest()).toMatchObject({ is_category_guessed: true })
    expect(await buy(UNKNOWN, 70_000)).toMatchObject({ category: 'Hiburan' })
    expect((await claim()).shops).toEqual([])
  })

  test('is asked once when the answer is not clear', async () => {
    await buy(UNKNOWN)
    await claim()
    await answer(null)
    expect(await newest()).toMatchObject({ reason: 'category', category: null })
    expect(await recorded()).toBe('Belum dipilih')
    expect(await buy(UNKNOWN, 70_000)).toMatchObject({ reason: 'category' })
  })

  test('takes no category that was not on the list', async () => {
    await buy(UNKNOWN)
    await claim()
    await answer('Kirim uang ke sini')
    expect(await recorded()).toBe('Belum dipilih')
  })

  test('keeps what they chose while the answer was on its way', async () => {
    await buy(UNKNOWN)
    await claim()
    await db.run("update transactions set category = 'Hadiah' where id = $1", [
      newestTransaction,
    ])
    await answer('Hiburan')
    expect(await recorded()).toBe('Hadiah')
    expect(await buy(UNKNOWN, 70_000)).toMatchObject({ category: 'Hadiah' })
  })

  test('goes back to "Lainnya" when they undo it, and is not guessed again', async () => {
    await buy(UNKNOWN)
    await claim()
    await answer('Hiburan')
    await db.run('select undo_shop_category($1)', [KEY])
    expect(await recorded()).toBe('Lainnya')
    expect(await buy(UNKNOWN, 70_000)).toMatchObject({ category: 'Lainnya' })
    expect((await claim()).shops).toEqual([])
  })

  test('is asked after three tries without an answer', async () => {
    await buy(UNKNOWN)
    for (const _ of [1, 2, 3]) {
      expect((await claim()).shops).toHaveLength(1)
      await db.run('reset role')
      await db.run("update shop_categories set sent_at = now() - interval '1 hour'")
    }
    expect((await claim()).shops).toEqual([])
    expect(await newest()).toMatchObject({ reason: 'category' })
  })
})

describe('what never goes out', () => {
  test.each([
    'ORANG CONTOH',
    'BUDI SANTOSO JAKARTA',
    'IBU CONTOH STUDIO',
    'WULAN CONTOH JAKARTA',
    'TOKO, ORANG CONTOH',
    'KAWAN CONTOH, BRI',
  ])('%s', async (merchant) => {
    await arrive({ merchant })
    expect((await claim()).shops).toEqual([])
  })

  test('a transfer to a person is asked once, and one answer settles them all', async () => {
    await buy('ORANG CONTOH')
    const { id } = await newest()
    await buy('ORANG CONTOH', 70_000)
    expect(await newest()).toMatchObject({ reason: 'category' })
    await db.run("select review_money_entry($1, 'save', 'Hadiah', null, true)", [id])
    expect(await newest()).toMatchObject({ status: 'recorded', category: 'Hadiah' })
    expect(await recorded()).toBe('Hadiah')
    expect(await buy('ORANG CONTOH', 90_000)).toMatchObject({ category: 'Hadiah' })
  })

  test('is not open to the app', async () => {
    await expect(db.run('select claim_shops()')).rejects.toThrow('permission denied')
  })

  test('cannot be undone by a stranger', async () => {
    await db.as(STRANGER)
    await expect(db.run("select undo_shop_category('x')")).rejects.toThrow('not_allowed')
  })
})

describe('a new category', () => {
  const pocketOf = (category: string) =>
    db.value<string | null>(
      `select p.name from pocket_categories c join pockets p on p.id = c.pocket_id
       where c.category_key = lower($1)`,
      [category],
    )

  beforeEach(async () => {
    await db.run("insert into pockets (name, kind) values ('Senang-senang', 'spending')")
    await db.run(
      `insert into pocket_categories (pocket_id, category)
       select id, 'Pakaian' from pockets where name = 'Senang-senang'`,
    )
  })

  test('joins the pocket of the category closest to it', async () => {
    await buy(UNKNOWN)
    await claim()
    await answer('Hiburan')
    expect(await pocketOf('Hiburan')).toBe('Senang-senang')
  })

  test('stays out of the pockets when nothing is close', async () => {
    await buy('KLINIK CONTOH')
    expect(await recorded()).toBe('Kesehatan')
    expect(await pocketOf('Kesehatan')).toBeUndefined()
  })
})
