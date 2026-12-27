import { describe, expect, test } from 'vitest'
import { DENNY, STRANGER, WULAN } from './database'
import {
  addPocket,
  allocate,
  db,
  openTestDatabase,
  plan,
  pocketIn,
  record,
  start,
} from './money-plan-steps'

openTestDatabase()

test('there is no plan before the first setup', async () => {
  expect(await db.value('select money_plan()')).toBeNull()
})

test('income waits to be divided and spending lowers its pocket', async () => {
  await start()
  const food = await addPocket('Makan')
  await record('2026-11-01', 'Gaji', 1_000_000)
  await allocate('2026-11-01', { [food]: 600_000 })
  await record('2026-11-20', ' makan ', 150_000)
  await record('2026-11-21', 'Makan', 50_000, WULAN)
  const november = await plan('2026-11-01')
  expect(november.unassigned).toBe(400_000)
  expect(pocketIn(november, 'Makan')).toMatchObject({
    allocated: 600_000,
    spent: 200_000,
    available: 400_000,
    spentBy: { [DENNY]: 150_000, [WULAN]: 50_000 },
  })
})

describe('at the end of the month', () => {
  test('a leftover returns, unless the pocket carries it', async () => {
    await start({ opening: 1_000_000 })
    const food = await addPocket('Makan')
    const holiday = await addPocket('Liburan', { kind: 'goal', leftover: 'carry' })
    await allocate('2026-11-01', { [food]: 300_000, [holiday]: 200_000 })
    await record('2026-11-05', 'Makan', 100_000)
    const december = await plan('2026-12-01')
    expect(december.unassigned).toBe(700_000)
    expect(pocketIn(december, 'Makan')).toMatchObject({ carried: 0, available: 0 })
    expect(pocketIn(december, 'Liburan')).toMatchObject({ available: 200_000 })
    expect(pocketIn(december, 'Makan')).toMatchObject({ previousAllocated: 300_000 })
  })

  test('overspending that was left lowers what can be divided next month', async () => {
    await start({ opening: 500_000 })
    const treats = await addPocket('Jajan', { leftover: 'carry' })
    await allocate('2026-11-01', { [treats]: 100_000 })
    await record('2026-11-05', 'Jajan', 160_000)
    expect(await plan('2026-11-01')).toMatchObject({ unassigned: 400_000 })
    const december = await plan('2026-12-01')
    expect(december.unassigned).toBe(340_000)
    expect(pocketIn(december, 'Jajan')?.available).toBe(0)
  })
})

test('all pockets and the undivided money always add up to the real money', async () => {
  await start({ opening: 750_000 })
  const food = await addPocket('Makan')
  const treats = await addPocket('Jajan', { leftover: 'carry' })
  await allocate('2026-11-01', { [food]: 400_000, [treats]: 90_000 })
  await allocate('2026-12-01', { [food]: 350_000, [treats]: 10_000 })
  await record('2026-11-02', 'Makan', 470_000)
  await record('2026-11-03', 'Jajan', 35_000)
  await record('2026-11-04', 'Parkir', 5_000)
  await record('2026-12-01', 'Gaji', 900_000)
  await record('2026-12-02', 'Jajan', 120_000)
  await record('2027-01-02', 'Makan', 15_000)
  const real = { '2026-11': 240_000, '2026-12': 1_020_000, '2027-01': 1_005_000 }
  for (const [month, money] of Object.entries(real)) {
    const current = await plan(`${month}-01`)
    const inPockets = current.pockets.reduce((sum, { available }) => sum + available, 0)
    expect(current.unassigned + inPockets).toBe(money)
  }
})

test('the pocket of one person only takes the spending of that person', async () => {
  await start()
  await addPocket('Jajan Wulan', { owner: WULAN, categories: ['Jajan'] })
  await addPocket('Jajan bersama', { categories: ['Jajan'] })
  await record('2026-11-02', 'Jajan', 20_000, WULAN)
  await record('2026-11-02', 'Jajan', 30_000, DENNY)
  const november = await plan('2026-11-01')
  expect(pocketIn(november, 'Jajan Wulan')?.spent).toBe(20_000)
  expect(pocketIn(november, 'Jajan bersama')?.spent).toBe(30_000)
})

test('spending without a pocket is listed and can be given one', async () => {
  await start({ opening: 100_000 })
  const car = await addPocket('Motor', { categories: [] })
  await record('2026-11-02', 'Parkir', 5_000)
  const before = await plan('2026-11-01')
  expect(before).toMatchObject({
    unassigned: 95_000,
    unsorted: [{ category: 'Parkir', amount: 5_000 }],
  })
  await db.run('select assign_category($1, $2)', ['parkir', car])
  const after = await plan('2026-11-01')
  expect(after).toMatchObject({ unassigned: 100_000, unsorted: [] })
  expect(pocketIn(after, 'Motor')?.spent).toBe(5_000)
})

test('a category picked for another pocket moves there', async () => {
  await start()
  await addPocket('Makan', { categories: ['Belanja', 'Galon'] })
  await addPocket('Rumah', { categories: ['belanja'] })
  const november = await plan('2026-11-01')
  expect(pocketIn(november, 'Makan')?.categories).toEqual(['Galon'])
  expect(pocketIn(november, 'Rumah')?.categories).toEqual(['belanja'])
})

test('removing a pocket gives its money back', async () => {
  await start({ opening: 100_000 })
  const food = await addPocket('Makan')
  await allocate('2026-11-01', { [food]: 60_000 })
  await db.run('delete from pockets where id = $1', [food])
  expect(await plan('2026-11-01')).toMatchObject({ unassigned: 100_000, pockets: [] })
})

describe('moving money between pockets', () => {
  test('covers overspending from another pocket', async () => {
    await start({ opening: 500_000 })
    const food = await addPocket('Makan')
    const treats = await addPocket('Jajan')
    await allocate('2026-11-01', { [food]: 300_000, [treats]: 100_000 })
    await record('2026-11-05', 'Jajan', 160_000)
    await db.run('select move_between_pockets($1, $2, $3, $4)', [
      '2026-11-01',
      food,
      treats,
      60_000,
    ])
    const november = await plan('2026-11-01')
    expect(pocketIn(november, 'Makan')?.available).toBe(240_000)
    expect(pocketIn(november, 'Jajan')?.available).toBe(0)
    expect(november.unassigned).toBe(100_000)
  })

  test('takes no more than there is', async () => {
    await start({ opening: 50_000 })
    const treats = await addPocket('Jajan')
    const move = db.run('select move_between_pockets($1, null, $2, $3)', [
      '2026-11-01',
      treats,
      60_000,
    ])
    await expect(move).rejects.toThrow('not_enough')
  })
})

test('someone who is not in the household sees and changes nothing', async () => {
  await start({ opening: 100_000 })
  await addPocket('Makan')
  await db.as(STRANGER)
  expect(await db.value('select money_plan($1)', ['2026-11-01'])).toBeNull()
  expect(await db.value('select count(*)::int from pockets')).toBe(0)
  await expect(addPocket('Baru')).rejects.toThrow('row-level security')
})
