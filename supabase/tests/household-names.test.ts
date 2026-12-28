import { beforeEach, describe, expect, test } from 'vitest'
import { openHousehold } from './household-steps'
import { db } from './money-plan-steps'

openHousehold('Mandiri', 'Jago')
beforeEach(() => db.run('reset role'))

const whose = (name: string) => db.value<string>('select whose_name($1)', [name])

describe('whose name it is', () => {
  test.each([
    ['wulan dewi contoh', 'own'],
    ['wulan dewi cont', 'own'],
    ['wulan dewi', 'own'],
    ['wxxxx dxxx cxxxxx', 'own'],
    ['wulxx dxxx conxxx', 'own'],
    ['denny contoh satu', 'own'],
    ['wulan lestari', 'namesake'],
    ['wxxxx lxxx cxxxxx', 'namesake'],
    ['wulxx dxxx contx', 'namesake'],
    ['wulandari contoh', 'strange'],
    ['sinxx', 'strange'],
    ['orang contoh', 'strange'],
  ])('%s is %s', async (name, expected) => {
    expect(await whose(name)).toBe(expected)
  })

  test('without a full name yet the first name is only likely', async () => {
    await db.run('delete from known_parties')
    expect(await whose('wulan lestari')).toBe('likely')
    expect(await whose('orang contoh')).toBe('strange')
  })
})

const read = (text: string, direction = 'out') =>
  db.value('select to_jsonb(read_party($1, $2))', [text, direction])

test.each([
  ['LINKAJA TOPUP, Oxxxx Cxx', { name: 'oxxxx cxx', place: 'LinkAja', is_wallet: true }],
  ['DANA, DNID oraXX', { name: 'oraxx', place: 'DANA', is_wallet: true }],
  ['ORANG CONTOH, DANA', { name: 'orang contoh', place: 'DANA', is_wallet: true }],
  ['ORANG CONTOH, Bank Lain', { name: 'orang contoh', place: 'Bank Lain' }],
  ['MEGA CONTOH, BRI', { name: 'mega contoh', place: 'BRI', is_wallet: false }],
  ['CICILAN CONTOH, ORANG CONTOH', { name: 'cicilan contoh', is_bill: true }],
  ['OVO', { name: null, place: 'OVO', is_wallet: true }],
  ['Transfer dana masuk', { name: null, place: null }],
])('%s is read as %j', async (text, expected) => {
  expect(await read(text)).toMatchObject(expected)
})
