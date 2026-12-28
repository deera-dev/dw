import { describe, expect, test } from 'vitest'
import { arrive, newest } from './bank-mail-steps'
import { DENNY, STRANGER } from './database'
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

const nothing = { spent: 0, received: 0 }
const box = 'second'
const answer = async (action: string) =>
  db.run('select review_money_entry($1, $2)', [(await newest()).id, action])
const accountId = (name: string) =>
  db.value<string>('select id from accounts where name = $1', [name])

describe('a name that is only half known', () => {
  test('one yes settles every mail that waits for it', async () => {
    await mail({ bank: 'Mandiri', to: 'WULAN LAINNYA', amount: 20_000 })
    await mail({ bank: 'Mandiri', to: 'WULAN LAINNYA, Bank Jago', amount: 30_000 })
    expect(await totals()).toEqual(nothing)
    expect(await waiting()).toBe(2)
    await answer('same')
    expect(await waiting()).toBe(0)
    expect(await totals()).toEqual(nothing)
    expect(await moves()).toEqual([
      'Mandiri > Mandiri Wulan 20000',
      'Mandiri > Jago 30000',
    ])
  })

  test('one no makes them all spending, also the next', async () => {
    await mail({ bank: 'Mandiri', to: 'WULAN LAINNYA', amount: 20_000 })
    await mail({ bank: 'Mandiri', to: 'WULAN LAINNYA', amount: 30_000 })
    await answer('separate')
    await mail({ bank: 'Mandiri', to: 'WULAN LAINNYA', amount: 40_000 })
    expect(await totals()).toEqual({ spent: 90_000, received: 0 })
    expect(await waiting()).toBe(0)
  })

  test('two mails that fit each other need no answer', async () => {
    await db.run('delete from known_parties')
    await mail({ bank: 'Mandiri', to: 'WULAN LAINNYA', amount: 20_000 })
    expect(await waiting()).toBe(1)
    await mail({ bank: 'Jago', mailbox: box, from: 'DENNY LAINNYA', amount: 20_000 })
    expect(await waiting()).toBe(0)
    expect(await moves()).toEqual(['Mandiri > Jago 20000'])
    await mail({ bank: 'Mandiri', to: 'WULAN LAINNYA', amount: 50_000, minute: 60 })
    expect(await waiting()).toBe(0)
    expect(await totals()).toEqual(nothing)
  })
})

describe('one tap', () => {
  test('turns spending into a move and joins the mail that is already there', async () => {
    await mail({ bank: 'Jago', mailbox: box, from: 'DENNY CONTOH SATU', amount: 20_000 })
    await mail({ bank: 'Mandiri', to: 'NAMA PANGGILAN', amount: 20_000, minute: 1 })
    expect(await totals()).toEqual({ spent: 20_000, received: 0 })
    await db.run('select mark_own_money((select id from transactions))')
    expect(await totals()).toEqual(nothing)
    expect(await moves()).toEqual(['Mandiri > Jago 20000'])
    await mail({ bank: 'Mandiri', to: 'NAMA PANGGILAN', amount: 60_000, minute: 9 })
    expect(await totals()).toEqual(nothing)
  })

  test('wins over a category that was chosen before', async () => {
    await mail({ bank: 'Mandiri', to: 'NAMA PANGGILAN', amount: 20_000 })
    await db.as(DENNY)
    await db.run("update transactions set category = 'Belanja'")
    await db.run('select mark_own_money((select id from transactions))')
    await mail({ bank: 'Mandiri', to: 'NAMA PANGGILAN', amount: 60_000 })
    expect(await totals()).toEqual(nothing)
  })

  test('is not for strangers', async () => {
    await mail({ bank: 'Mandiri', to: 'NAMA PANGGILAN', amount: 20_000 })
    const id = await db.value('select id from transactions')
    await db.as(STRANGER)
    await expect(db.run('select mark_own_money($1)', [id])).rejects.toThrow('not_allowed')
  })

  test('turns a move back into spending without forgetting their name', async () => {
    await mail({ bank: 'Mandiri', to: 'WULAN DEWI CONTOH', amount: 20_000 })
    await db.run('select correct_transfer((select id from account_transfers))')
    expect(await totals()).toEqual({ spent: 20_000, received: 0 })
    await mail({ bank: 'Mandiri', to: 'WULAN DEWI CONTOH', amount: 60_000, minute: 9 })
    expect(await totals()).toEqual({ spent: 20_000, received: 0 })
  })
})

test('an account that they change is remembered, and the made one goes', async () => {
  const to = 'WULAN DEWI CONTOH, OCBC'
  await mail({ bank: 'Mandiri', to, amount: 20_000 })
  await db.as(DENNY)
  await db.run('update account_transfers set to_account_id = $1', [
    await accountId('Jago'),
  ])
  expect(Object.keys(await balances())).not.toContain('OCBC Wulan')
  await mail({ bank: 'Mandiri', to, amount: 30_000 })
  expect(await moves()).toEqual(['Mandiri > Jago 20000', 'Mandiri > Jago 30000'])
})

test('a deleted move takes its fee along', async () => {
  await mail({ bank: 'Mandiri', to: 'WULAN DEWI CONTOH', amount: 22_500 })
  await mail({ bank: 'Jago', from: 'DENNY CONTOH SATU', amount: 20_000 })
  expect(await totals()).toEqual({ spent: 2_500, received: 0 })
  await db.as(DENNY)
  await db.run('delete from account_transfers')
  expect(await totals()).toEqual(nothing)
})

test('cash from a machine is still theirs, also without a cash account', async () => {
  await arrive({ bank: 'Mandiri', merchant: null, is_cash: true, amount: 300_000 })
  await arrive({ bank: 'Mandiri', merchant: 'Cardless - Tarik Tunai', amount: 200_000 })
  expect(await totals()).toEqual(nothing)
  expect(await moves()).toEqual(['Mandiri > Tunai 200000', 'Mandiri > Tunai 300000'])
})

describe('one payment told twice', () => {
  const moment = at(0).replace(/\d\d\.\d{3}Z$/, '05.000Z')
  const mail2 = { bank: 'Mandiri', merchant: 'KOPI CONTOH', occurred_at: moment }

  test('by two mails with the same second is one', async () => {
    await arrive(mail2)
    await arrive(mail2)
    await arrive(mail2, box)
    expect(await totals()).toEqual({ spent: 50_000, received: 0 })
  })

  test('is two when the seconds differ', async () => {
    await arrive(mail2)
    await arrive({ ...mail2, occurred_at: moment.replace('05.000', '06.000') })
    expect(await totals()).toEqual({ spent: 100_000, received: 0 })
  })
})

describe('a move that they also wrote down or photographed', () => {
  const told = async (patch: Record<string, unknown>) =>
    send({
      source: 'note',
      amount: 20_000,
      account_id: await accountId('Mandiri'),
      occurred_at: at(0),
      ...patch,
    })
  const byMail = () => mail({ bank: 'Mandiri', to: 'WULAN DEWI CONTOH', amount: 20_000 })

  test.each([[false], [true]])('is one move, mail first: %s', async (isMailFirst) => {
    const write = async () => {
      await db.as(DENNY)
      await told({ direction: 'transfer', to_account_id: await accountId('Jago') })
    }
    for (const step of isMailFirst ? [byMail, write] : [write, byMail]) await step()
    expect(await moves()).toEqual(['Mandiri > Jago 20000'])
    expect(await totals()).toEqual(nothing)
  })

  test('as "transfer ke wulan" is no spending', async () => {
    await db.as(DENNY)
    await told({ note: 'transfer ke wulan', category: 'Transfer' })
    await byMail()
    expect(await moves()).toEqual(['Mandiri > Mandiri Wulan 20000'])
    expect(await totals()).toEqual(nothing)
  })

  test('leaves a purchase of the same amount alone', async () => {
    await byMail()
    await db.as(DENNY)
    await told({ note: 'bensin', category: 'Transport' })
    expect(await totals()).toEqual({ spent: 20_000, received: 0 })
  })
})

test('a wallet company without a name is never remembered as theirs', async () => {
  const from = 'FINTEK KARYA NUSANTARA, Bank CIMB'
  await mail({ bank: 'Mandiri', to: 'LINKAJA, Wxxxx Dxxx Cxxxxx', amount: 80_000 })
  await mail({ bank: 'Jago', from, amount: 80_000, minute: 1 })
  expect(await moves()).toEqual(['Mandiri > Jago 80000'])
  await mail({ bank: 'Jago', from, amount: 40_000, minute: 90 })
  expect(await waiting()).toBe(1)
  await answer('same')
  await mail({ bank: 'Jago', from, amount: 30_000, minute: 95 })
  expect(await waiting()).toBe(1)
})
