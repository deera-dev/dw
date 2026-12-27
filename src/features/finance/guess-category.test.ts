import { beforeEach, expect, test } from 'vitest'
import { invoke, startStandIn, toReply } from '@/test/stand-in-claude'
import { guessCategories } from './guess-category'

beforeEach(startStandIn)

const CATEGORIES = ['Makan', 'Transport']

test('every label gets a category that exists, or none', async () => {
  invoke.mockResolvedValue(toReply({ categories: ['Makan', 'Hiburan', null] }))
  const guessed = await guessCategories(
    ['nasi padang', 'bioskop', 'Budi'],
    'out',
    CATEGORIES,
  )
  expect(guessed).toEqual(['Makan', null, null])
  const content = invoke.mock.calls[0]?.[1].body.messages[0].content
  expect(content).toContain('- nasi padang')
  expect(content).toContain('- Transport')
})

test('an answer that does not line up is not used', async () => {
  invoke.mockResolvedValue(toReply({ categories: ['Makan'] }))
  expect(await guessCategories(['kopi', 'parkir'], 'out', CATEGORIES)).toEqual([
    null,
    null,
  ])
})

test('nothing is asked without categories, and a failure guesses nothing', async () => {
  expect(await guessCategories(['kopi'], 'out', [])).toEqual([null])
  expect(invoke).not.toHaveBeenCalled()
  invoke.mockResolvedValue({ data: null, error: new Error('offline') })
  expect(await guessCategories(['kopi'], 'out', CATEGORIES)).toEqual([null])
})
