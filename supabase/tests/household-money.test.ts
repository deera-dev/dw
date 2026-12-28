import { describe, expect, test } from 'vitest'
import { balances, mail, moves, openHousehold, totals, waiting } from './household-steps'

openHousehold('Mandiri', 'Jago', 'Permata')

const nothing = { spent: 0, received: 0 }
const wulansBox = 'second'

describe('money from one of them to the other', () => {
  test('with one mail is a transfer, and what it buys is counted once', async () => {
    await mail({ bank: 'Mandiri', to: 'WULAN DEWI CONTOH', amount: 500_000 })
    expect(await totals()).toEqual(nothing)
    await mail({
      bank: 'Mandiri',
      mailbox: wulansBox,
      to: 'WARUNG CONTOH',
      amount: 120_000,
      minute: 30,
    })
    expect(await totals()).toEqual({ spent: 120_000, received: 0 })
    expect(await moves()).toEqual(['Mandiri > Mandiri Wulan 500000'])
    expect(await balances()).toMatchObject({
      Mandiri: -500_000,
      'Mandiri Wulan': 380_000,
    })
  })

  test.each([
    ['the outgoing mail first', false, 0],
    ['the incoming mail first', true, 0],
    ['hours apart', false, 300],
  ])('with two mails is one transfer, %s', async (_, isReversed, minute) => {
    const out = () =>
      mail({ bank: 'Mandiri', to: 'WULAN DEWI CONTOH, Bank Jago', amount: 500_000 })
    const into = () =>
      mail({
        bank: 'Jago',
        mailbox: wulansBox,
        from: 'DENNY CONTOH SATU, Bank Mandiri',
        amount: 500_000,
        minute,
      })
    for (const step of isReversed ? [into, out] : [out, into]) await step()
    expect(await moves()).toEqual(['Mandiri > Jago 500000'])
    expect(await totals()).toEqual(nothing)
    expect(await waiting()).toBe(0)
  })

  test('only the fee is spending', async () => {
    await mail({ bank: 'Mandiri', to: 'WULAN DEWI CONTOH', amount: 502_500 })
    await mail({ bank: 'Jago', from: 'DENNY CONTOH SATU', amount: 500_000, minute: 1 })
    expect(await moves()).toEqual(['Mandiri > Jago 500000'])
    expect(await totals()).toEqual({ spent: 2_500, received: 0 })
    expect(await balances()).toMatchObject({ Mandiri: -502_500, Jago: 500_000 })
  })

  test('goes to an account that is made when DW does not know it', async () => {
    await mail({ bank: 'Mandiri', to: 'WULAN DEWI CONTOH, OCBC', amount: 90_000 })
    expect(await moves()).toEqual(['Mandiri > OCBC Wulan 90000'])
    await mail({ bank: 'OCBC', mailbox: wulansBox, to: 'APOTEK CONTOH', amount: 40_000 })
    expect(await totals()).toEqual({ spent: 40_000, received: 0 })
    expect(await balances()).toMatchObject({ 'OCBC Wulan': 50_000 })
    expect(Object.keys(await balances())).toHaveLength(5)
  })
})

describe('money through a wallet', () => {
  const topUp = 'LINKAJA TOPUP, Wxxxx Dxxx Cxxxxx'

  test('is one move between the banks plus its fee', async () => {
    await mail({ bank: 'Mandiri', to: topUp, amount: 136_000 })
    await mail({
      bank: 'Jago',
      from: 'LinkAja Wulan Dewi Contoh, NAMA LAIN',
      amount: 135_000,
      minute: 1,
    })
    expect(await moves()).toEqual(['Mandiri > Jago 135000'])
    expect(await totals()).toEqual({ spent: 1_000, received: 0 })
    expect(Object.keys(await balances())).toHaveLength(4)
  })

  test('is one move when the other bank names only the company', async () => {
    await mail({ bank: 'Mandiri', to: topUp, amount: 326_000 })
    await mail({
      bank: 'Jago',
      from: 'FINTEK KARYA NUSANTARA, Bank CIMB Niaga',
      amount: 325_000,
      minute: 1,
    })
    await mail({ bank: 'Jago', to: 'ORANG CONTOH, BRI', amount: 325_000, minute: 1 })
    expect(await moves()).toEqual(['Mandiri > Jago 325000'])
    expect(await totals()).toEqual({ spent: 326_000, received: 0 })
    expect(await waiting()).toBe(0)
  })

  test('takes the nearest top-up, not the first one found', async () => {
    const to = 'DANA, DNID wulXX dXXX conXXX'
    await mail({ bank: 'Mandiri', to, amount: 73_000 })
    await mail({ bank: 'Mandiri', to, amount: 62_500, minute: 480 })
    const from = 'DENNY CONTOH SATU, DANA'
    await mail({ bank: 'Jago', from, amount: 61_300, minute: 481 })
    expect(await moves()).toEqual(['Mandiri > Jago 61300', 'Mandiri > DANA Wulan 73000'])
    expect(await totals()).toEqual({ spent: 1_200, received: 0 })
  })

  test('is recognised by the number that stands for the wallet', async () => {
    await mail({ bank: 'Permata', to: 'DNID wulXX dXXX conXXX', amount: 41_700 })
    const from = 'DENNY CONTOH SATU, DANA'
    await mail({ bank: 'Jago', from, amount: 40_700, minute: 0 })
    expect(await moves()).toEqual(['Permata > Jago 40700'])
    expect(await totals()).toEqual({ spent: 1_000, received: 0 })
  })

  test('that stays in the wallet is no spending until it is spent', async () => {
    await mail({ bank: 'Mandiri', to: 'OVO, WULAN DEWI CONTOH', amount: 100_000 })
    expect(await totals()).toEqual(nothing)
    await mail({ bank: 'OVO', mailbox: wulansBox, to: 'KOPI CONTOH', amount: 30_000 })
    expect(await totals()).toEqual({ spent: 30_000, received: 0 })
    expect(await balances()).toMatchObject({ 'OVO Wulan': 70_000 })
  })

  test('of somebody else is spending', async () => {
    await mail({ bank: 'Mandiri', to: 'DANA, DNID sinXX', amount: 73_000 })
    expect(await totals()).toEqual({ spent: 73_000, received: 0 })
    expect(await moves()).toEqual([])
  })

  test('from a wallet without a name is asked once', async () => {
    await mail({
      bank: 'Jago',
      from: 'FINTEK KARYA NUSANTARA, Bank CIMB',
      amount: 80_000,
    })
    expect(await waiting()).toBe(1)
    expect(await totals()).toEqual(nothing)
  })
})

describe('money of other people', () => {
  test('stays income and spending, also with the same amount', async () => {
    await mail({ bank: 'Mandiri', from: 'KAWAN CONTOH', amount: 300_000 })
    await mail({ bank: 'Jago', to: 'ORANG CONTOH, BRI', amount: 300_000, minute: 40 })
    expect(await totals()).toEqual({ spent: 300_000, received: 300_000 })
    expect(await moves()).toEqual([])
    expect(await waiting()).toBe(0)
  })

  test('within minutes is asked, and only one side counts until then', async () => {
    await mail({ bank: 'Jago', to: 'ORANG CONTOH', amount: 300_000 })
    await mail({ bank: 'Mandiri', from: 'KAWAN CONTOH', amount: 300_000, minute: 3 })
    expect(await totals()).toEqual({ spent: 300_000, received: 0 })
    expect(await waiting()).toBe(1)
  })

  test('is never swallowed by a move of the same amount', async () => {
    await mail({ bank: 'Mandiri', to: 'WULAN DEWI CONTOH, Bank Jago', amount: 50_000 })
    await mail({ bank: 'Jago', from: 'KAWAN CONTOH', amount: 50_000, minute: 2 })
    await mail({ bank: 'Jago', from: 'DENNY CONTOH SATU', amount: 50_000, minute: 3 })
    expect(await totals()).toEqual({ spent: 0, received: 50_000 })
    expect(await moves()).toEqual(['Mandiri > Jago 50000'])
  })

  test('a bill with their own name as the customer is spending', async () => {
    await mail({
      bank: 'Mandiri',
      to: 'CICILAN CONTOH, WULAN DEWI CONTOH',
      amount: 90_000,
    })
    expect(await totals()).toEqual({ spent: 90_000, received: 0 })
  })
})

test('a move is no double of money that somebody else sent that day', async () => {
  await mail({ bank: 'Mandiri', from: 'KAWAN CONTOH', amount: 70_000 })
  await mail({
    bank: 'Mandiri',
    to: 'WULAN DEWI CONTOH, Bank Jago',
    amount: 70_000,
    minute: 30,
  })
  await mail({ bank: 'Jago', from: 'DENNY CONTOH SATU', amount: 70_000, minute: 31 })
  expect(await totals()).toEqual({ spent: 0, received: 70_000 })
  expect(await moves()).toEqual(['Mandiri > Jago 70000'])
  expect(await waiting()).toBe(0)
})
