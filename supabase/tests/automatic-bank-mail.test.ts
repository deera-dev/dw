import { describe, expect, test } from 'vitest'
import { arrive, newest, openMailDatabase } from './bank-mail-steps'
import { saved, transfers } from './money-entry-steps'
import { addPocket, db, start } from './money-plan-steps'

openMailDatabase()

const bank = 'Contoh'

describe('the category of a clear mail', () => {
  test.each([
    ['RISOLES CONTOH 02', 'Jajan'],
    ['KLINIK CONTOH', 'Kesehatan'],
    ['SPBU 34 CONTOH', 'Transport'],
    ['KOPI PASAR CONTOH', 'Jajan'],
    ['PT CONTOH', 'Lainnya'],
  ])('%s is saved as %s', async (merchant, category) => {
    await arrive({ merchant })
    expect(await newest()).toMatchObject({
      status: 'recorded',
      category,
      is_category_guessed: true,
    })
    expect(await saved()).toMatchObject([{ category }])
  })

  test('uses the word they use themselves', async () => {
    await db.run(
      `insert into transactions (type, amount, category, recorded_by, transaction_date)
       values ('pengeluaran', 9000, 'Makan', auth.uid(), '2026-01-01'),
         ('pengeluaran', 9000, 'Kondangan', auth.uid(), '2026-01-01')`,
    )
    await arrive({ merchant: 'BAKSO CONTOH' })
    expect(await newest()).toMatchObject({ category: 'Makan' })
    await arrive({ merchant: 'KONDANGAN CONTOH', amount: 20_000 })
    expect(await newest()).toMatchObject({ category: 'Kondangan' })
  })

  test('prefers the word of a pocket', async () => {
    await start()
    await addPocket('Makanan')
    await arrive({ merchant: 'BAKSO CONTOH' })
    expect(await newest()).toMatchObject({ category: 'Makanan' })
  })

  test('is learned from a later change', async () => {
    await arrive({ merchant: 'PT CONTOH 01' })
    await db.run("update transactions set category = 'Servis motor'")
    expect(await newest()).toMatchObject({
      category: 'Servis motor',
      is_category_guessed: false,
    })
    await arrive({ merchant: 'PT CONTOH 02', amount: 20_000 })
    expect(await newest()).toMatchObject({
      status: 'recorded',
      category: 'Servis motor',
      is_category_guessed: false,
    })
  })

  test('gives way to the photo of the same purchase', async () => {
    await arrive({ merchant: 'PT CONTOH' })
    await db.run('select record_money_entry($1)', [
      JSON.stringify({
        source: 'statement',
        source_key: 'photo',
        direction: 'out',
        amount: 50_000,
        category: 'Servis motor',
        account_id: (await newest()).account_id,
        occurred_at: new Date().toISOString(),
      }),
    ])
    expect(await saved()).toMatchObject([{ category: 'Servis motor' }])
  })

  test('is not brought back after it was removed', async () => {
    const mail = await arrive()
    await db.run('delete from transactions')
    await arrive({ message: mail.message })
    expect(await saved()).toEqual([])
  })
})

describe('what may be their own money', () => {
  test.each([
    ['ISI SALDO CONTOH', 'out'],
    ['TOP UP CONTOH', 'out'],
    ['WULAN CONTOH, Bank Lain', 'out'],
    ['DENNY CONTOH', 'in'],
    ['Tarik Tunai', 'out'],
    [null, 'out'],
  ])('%s, %s, is asked', async (merchant, direction) => {
    await arrive({ merchant, direction })
    expect(await newest()).toMatchObject({ status: 'needs_review', reason: 'category' })
    expect(await transfers()).toBeNull()
  })

  test('is saved once they say that it was no transfer', async () => {
    await arrive({ merchant: 'ORANG CONTOH', bank }, 'first')
    await arrive(
      {
        merchant: 'WULAN CONTOH',
        direction: 'in',
        bank: 'Lain',
        occurred_at: new Date(Date.now() - 7_200_000).toISOString(),
      },
      'second',
    )
    const asked = await newest()
    expect(asked).toMatchObject({ reason: 'possible_transfer' })
    await db.run("select review_money_entry($1, 'separate')", [asked.id])
    expect(await newest()).toMatchObject({ status: 'recorded', category: 'Lainnya' })
  })
})
