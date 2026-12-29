import { beforeEach, expect, test } from 'vitest'
import { DENNY, STRANGER, WULAN } from './database'
import {
  access,
  asOwner,
  isOpen,
  OTHER_PIN,
  PIN,
  setPin,
  signInAs,
  startWithPin,
  unlock,
  withoutLogin,
} from './document-steps'
import { db, openTestDatabase } from './money-plan-steps'

openTestDatabase()

const FIVE_MINUTES = 300
const WRONG = '000001'

async function failTimes(times: number) {
  for (let turn = 1; turn < times; turn++) await unlock(WRONG)
  return unlock(WRONG)
}

const endLock = () =>
  asOwner("update document_pin_tries set locked_until = now() - interval '1 second'")

beforeEach(startWithPin)

test('one PIN opens the documents for both of us', async () => {
  expect(await isOpen()).toBe(false)
  expect(await unlock(PIN)).toBe('right')
  expect(await isOpen()).toBe(true)
  expect(await access()).toMatchObject({
    hasPin: true,
    changedBy: WULAN,
    openSeconds: FIVE_MINUTES,
    lockedSeconds: 0,
  })
})

test('it opens one phone, for five minutes', async () => {
  await unlock(PIN)
  await signInAs(DENNY, 'another-phone')
  expect(await isOpen()).toBe(false)
  await asOwner("update document_unlocks set open_until = now() - interval '1 second'")
  await signInAs(DENNY)
  expect(await isOpen()).toBe(false)
  expect(await access()).toMatchObject({ openSeconds: 0 })
})

test('five wrong tries wait five minutes, and the right PIN waits too', async () => {
  expect(await failTimes(4)).toBe('wrong')
  expect(await unlock(WRONG)).toBe('locked')
  expect(await unlock(PIN)).toBe('locked')
  expect(await access()).toMatchObject({ lockedSeconds: FIVE_MINUTES })
  await endLock()
  await signInAs(DENNY)
  expect(await unlock(PIN)).toBe('right')
})

test('the wait doubles and stops at an hour', async () => {
  const waits: number[] = []
  for (let round = 0; round < 6; round++) {
    await failTimes(5)
    waits.push((await access()).lockedSeconds / 60)
    await endLock()
    await signInAs(DENNY)
  }
  expect(waits).toEqual([5, 10, 20, 40, 60, 60])
})

test('wrong tries on one side leave the other one free', async () => {
  await failTimes(5)
  await signInAs(WULAN, 'her-phone')
  expect(await unlock(PIN)).toBe('right')
})

test('a new PIN needs the old one, and shuts the other phone', async () => {
  await unlock(PIN)
  await signInAs(WULAN, 'her-phone')
  expect(await setPin(OTHER_PIN, WRONG)).toBe('wrong')
  expect(await setPin(OTHER_PIN)).toBe('login')
  expect(await setPin(OTHER_PIN, PIN)).toBe('right')
  expect(await isOpen()).toBe(true)
  await signInAs(DENNY)
  expect(await isOpen()).toBe(false)
  expect(await unlock(PIN)).toBe('wrong')
  expect(await unlock(OTHER_PIN)).toBe('right')
})

test('a forgotten PIN is replaced right after signing in again', async () => {
  await failTimes(5)
  await signInAs(DENNY, 'phone', 6)
  expect(await setPin(OTHER_PIN)).toBe('login')
  await signInAs(DENNY, 'signed-in-again', 1)
  expect(await setPin(OTHER_PIN)).toBe('right')
  expect(await isOpen()).toBe(true)
  expect(await access()).toMatchObject({ changedBy: DENNY })
})

test.each(['111111', '123456', '987654', '012345'])('refuses %s', async (pin) => {
  expect(await setPin(pin, PIN)).toBe('easy')
  expect(await unlock(PIN)).toBe('right')
})

test.each(['12345', '1234567', 'abcdef', ''])(
  'needs six digits, not "%s"',
  async (pin) => {
    await expect(setPin(pin, PIN)).rejects.toThrow('pin_wrong')
  },
)

test.each(['document_pin', 'document_pin_tries', 'document_unlocks'])(
  'nobody reads %s',
  async (table) => {
    await expect(db.run(`select * from ${table}`)).rejects.toThrow('permission denied')
  },
)

test.each([
  'select check_document_pin($1)',
  'select open_documents_here() where $1::text is not null',
])('the inner steps are out of reach: %s', async (call) => {
  await expect(db.run(call, [PIN])).rejects.toThrow('permission denied')
})

test('another account cannot use the PIN', async () => {
  await signInAs(STRANGER, 'phone')
  expect(await isOpen()).toBe(false)
  await expect(unlock(PIN)).rejects.toThrow('not_allowed')
})

test('nobody tries a PIN without a login', async () => {
  await withoutLogin()
  await expect(unlock(PIN)).rejects.toThrow('permission denied')
})
