import { expect, test } from 'vitest'
import { isGenuine, readAnswer, signAnswer } from './answers.ts'

const answer = { label: 'Setuju', kind: 'purchase', ref: 'one', answer: 'yes' } as const

test('only an answer signed for that person and thing is taken', async () => {
  const signed = await signAnswer('secret', 'wulan', answer)
  expect(await isGenuine('secret', signed)).toBe(true)
  expect(await isGenuine('other', signed)).toBe(false)
  for (const change of [{ person: 'denny' }, { ref: 'two' }, { answer: 'no' }]) {
    expect(await isGenuine('secret', { ...signed, ...change })).toBe(false)
  }
})

test('anything else is not an answer', async () => {
  const signed = await signAnswer('secret', 'wulan', answer)
  expect(readAnswer(signed)).toEqual(signed)
  for (const value of [null, 'text', {}, { ...signed, ref: 1 }]) {
    expect(readAnswer(value)).toBeNull()
  }
})
