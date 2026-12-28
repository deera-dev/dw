import { describe, expect, test } from 'vitest'
import { DENNY } from './database'
import {
  at,
  balances,
  mail,
  moves,
  openHousehold,
  totals,
  waiting,
} from './household-steps'
import { send } from './money-entry-steps'
import { db } from './money-plan-steps'

openHousehold('Mandiri', 'Jago')

const topUp = 'LINKAJA TOPUP, Wxxxx Dxxx Cxxxxx'
const company = 'FINTEK KARYA NUSANTARA, Bank CIMB Niaga'
const topUpMail = () => mail({ bank: 'Mandiri', to: topUp, amount: 326_000 })
const companyMail = () =>
  mail({ bank: 'Jago', from: company, amount: 325_000, minute: 1 })

async function learn(merchant: string, direction: 'in' | 'out') {
  await db.run('reset role')
  await db.run(
    `insert into category_rules (match_on, match_key, direction, category)
     values ('merchant', money_match_key($1), $2, 'Hadiah')`,
    [merchant, direction],
  )
}

describe('a category that was once chosen', () => {
  test.each([
    ['first', [topUpMail, companyMail]],
    ['last', [companyMail, topUpMail]],
  ])('does not split a move, top-up mail %s', async (_, mails) => {
    await learn(company, 'in')
    await learn(topUp, 'out')
    for (const arrives of mails) await arrives()
    expect(await moves()).toEqual(['Mandiri > Jago 325000'])
    expect(await totals()).toEqual({ spent: 1_000, received: 0 })
    expect(await waiting()).toBe(0)
  })

  test('keeps a whole chain right', async () => {
    await learn(company, 'in')
    await db.as(DENNY)
    await send({
      source: 'statement',
      direction: 'in',
      amount: 325_000,
      merchant: 'Struk',
      category: 'Transfer',
      account_id: await db.value("select id from accounts where name = 'Mandiri'"),
      occurred_at: at(-28),
    })
    await topUpMail()
    await companyMail()
    await mail({ bank: 'Jago', to: 'ORANG CONTOH, BRI', amount: 325_000, minute: 1 })
    expect(await moves()).toEqual(['Mandiri > Jago 325000'])
    expect(await totals()).toEqual({ spent: 326_000, received: 325_000 })
    expect(await balances()).toMatchObject({ Mandiri: -1_000, Jago: 0 })
    expect(await waiting()).toBe(0)
  })

  test('does not count money from a nameless wallet before it is answered', async () => {
    await learn(company, 'in')
    await companyMail()
    expect(await waiting()).toBe(1)
    expect(await totals()).toEqual({ spent: 0, received: 0 })
  })

  test('does not turn their own full or masked name into spending', async () => {
    for (const to of [topUp, 'WULAN DEWI CONTOH']) {
      await learn(to, 'out')
      await mail({ bank: 'Mandiri', to, amount: 20_000 })
    }
    expect(await totals()).toEqual({ spent: 0, received: 0 })
    expect(await moves()).toHaveLength(2)
  })

  test('still decides for somebody else, also through a wallet', async () => {
    for (const to of ['ORANG CONTOH', 'LINKAJA TOPUP, Oxxxx Cxxxxx']) {
      await learn(to, 'out')
      await mail({ bank: 'Mandiri', to, amount: 20_000 })
    }
    expect(await totals()).toEqual({ spent: 40_000, received: 0 })
    expect(await moves()).toEqual([])
    expect(await waiting()).toBe(0)
  })
})

test('a move takes the place of the same money typed by hand', async () => {
  await db.as(DENNY)
  await db.run(
    `insert into transactions (type, amount, category, account_id, recorded_by, transaction_date)
     select 'pemasukan', 325000, 'Transfer', id, $1,
       (now() at time zone 'Asia/Jakarta')::date - 1
     from accounts where name = 'Jago'`,
    [DENNY],
  )
  await topUpMail()
  await companyMail()
  expect(await moves()).toEqual(['Mandiri > Jago 325000'])
  expect(await totals()).toEqual({ spent: 1_000, received: 0 })
})
