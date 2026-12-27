import { randomUUID } from 'node:crypto'
import { describe, expect, test } from 'vitest'
import { WULAN } from './database'
import { db, type Plan, plan, pocketIn, record } from './money-plan-steps'
import {
  answerAsWulan,
  askFor,
  buy,
  openHousehold,
  pockets,
  settle,
  TODAY,
} from './purchase-steps'

openHousehold()

const january = () => plan('2027-01-01')
const left = (from: Plan, name: string) => pocketIn(from, name)?.available
const status = (id: string) =>
  db.value<string | undefined>('select status from purchases where id = $1', [id])

describe('buying', () => {
  test('records the spending once, also when it is sent twice', async () => {
    await settle()
    const id = randomUUID()
    const first = await buy({ id, name: 'Kopi', price: 45_000, category: 'Jajan' })
    await buy({ id, name: 'Kopi', price: 45_000, category: 'Jajan' })
    expect(first).toEqual({ id, status: 'recorded' })
    expect(left(await january(), 'Jajan')).toBe(185_000)
  })

  test('covers what is missing from another pocket and undoes both', async () => {
    await settle()
    const { id } = await buy({ price: 480_000, category: 'Jajan', cover: pockets.home })
    const after = await january()
    expect(left(after, 'Jajan')).toBe(0)
    expect(left(after, 'Rumah')).toBe(50_000)
    await db.run('select undo_purchase($1)', [id])
    const before = await january()
    expect(left(before, 'Jajan')).toBe(230_000)
    expect(left(before, 'Rumah')).toBe(300_000)
    expect(await status(id)).toBeUndefined()
  })

  test('covers from the undivided money', async () => {
    await settle()
    await buy({ price: 480_000, category: 'Jajan', cover: 'unassigned' })
    const after = await january()
    expect(after.unassigned).toBe(50_000)
    expect(left(after, 'Jajan')).toBe(0)
  })

  test('something outside the pockets can be paid from a target', async () => {
    await settle()
    await buy({ price: 450_000, category: 'Perabot', cover: pockets.trip })
    const after = await january()
    expect(after.unassigned).toBe(0)
    expect(left(after, 'Liburan')).toBe(2_575_000)
  })

  test('without a cover the shortage stays visible', async () => {
    await settle()
    await buy({ price: 480_000, category: 'Jajan' })
    expect(left(await january(), 'Jajan')).toBe(-250_000)
  })

  test('saves nothing when the cover does not have enough', async () => {
    await settle()
    const id = randomUUID()
    await db.run('savepoint before_buying')
    await expect(
      buy({ id, price: 495_000, category: 'Bensin', cover: pockets.home }),
    ).resolves.toBeTruthy()
    await db.run('rollback to savepoint before_buying')
    await record(TODAY, 'Rumah', 200_000)
    await db.run('savepoint before_buying')
    await expect(
      buy({ id, price: 480_000, category: 'Jajan', cover: pockets.home }),
    ).rejects.toThrow('not_enough')
    await db.run('rollback to savepoint before_buying')
    expect(await status(id)).toBeUndefined()
    expect(left(await january(), 'Jajan')).toBe(230_000)
  })

  test('something already recorded today is not counted twice', async () => {
    await settle()
    await db.run('update transactions set account_id = null')
    const first = await buy({ price: 100_000, category: 'Jajan' })
    expect(first.status).toBe('recorded')
    expect(left(await january(), 'Jajan')).toBe(130_000)
  })
})

describe('above the limit', () => {
  test('waits until the other one agrees', async () => {
    await settle()
    const id = await askFor('Kursi', 1_000_000, 'Perabot')
    const purchase = { id, price: 1_000_000, category: 'Perabot', cover: pockets.trip }
    await db.run('savepoint asked')
    await expect(buy(purchase)).rejects.toThrow('agreement_missing')
    await db.run('rollback to savepoint asked')
    await answerAsWulan(id, true)
    expect(await status(id)).toBe('agreed')
    await buy(purchase)
    expect(await status(id)).toBe('bought')
  })

  test('nobody agrees to their own request', async () => {
    await settle()
    const id = await askFor('Kursi', 1_000_000, 'Perabot')
    await expect(db.run('select answer_purchase($1, true)', [id])).rejects.toThrow(
      'purchase_not_open',
    )
  })

  test('an agreement does not stretch to a higher price', async () => {
    await settle()
    const id = await askFor('Kursi', 1_000_000, 'Perabot')
    await answerAsWulan(id, true)
    await expect(buy({ id, price: 1_200_000, category: 'Perabot' })).rejects.toThrow(
      'agreement_missing',
    )
  })

  test('a no is kept as an answer', async () => {
    await settle()
    const id = await askFor('Kursi', 1_000_000, 'Perabot')
    await answerAsWulan(id, false)
    expect(await status(id)).toBe('declined')
    expect(await db.value('select answered_by from purchases where id = $1', [id])).toBe(
      WULAN,
    )
  })
})

describe('waiting', () => {
  const wait = () =>
    db.value<string>('select wait_for_purchase($1, $2, $3, $4, $5)', [
      'Sepatu',
      480_000,
      'Jajan',
      '2027-02-01',
      'Sepatu sudah boleh dibeli',
    ])

  test('puts one reminder in the calendar at eight in the morning', async () => {
    await settle()
    await wait()
    expect(
      await db.value(
        `select jsonb_build_object('title', title, 'at',
           to_char(start_at at time zone 'Asia/Jakarta', 'YYYY-MM-DD HH24:MI'))
         from reminders`,
      ),
    ).toEqual({ title: 'Sepatu sudah boleh dibeli', at: '2027-02-01 08:00' })
  })

  test('dropping it also removes the reminder', async () => {
    await settle()
    const id = await wait()
    await db.run('select drop_purchase($1)', [id])
    expect(await db.value('select count(*)::int from reminders')).toBe(0)
    expect(await status(id)).toBeUndefined()
  })

  test('buying it removes the reminder', async () => {
    await settle()
    const id = await wait()
    await buy({
      id,
      name: 'Sepatu',
      price: 480_000,
      category: 'Jajan',
      cover: 'unassigned',
    })
    expect(await db.value('select count(*)::int from reminders')).toBe(0)
    expect(await status(id)).toBe('bought')
  })
})
