import { expect, test } from 'vitest'
import { samplePlan, samplePocket } from '@/features/finance/plan/sample-plan'
import { readPocketNews } from './pocket-news'

const makan = samplePocket('Makan', { allocated: 1_000_000, spent: 400_000 })
const jajan = (spent: number) => samplePocket('Jajan', { allocated: 100_000, spent })

const newsOf = (...pockets: ReturnType<typeof samplePocket>[]) =>
  readPocketNews(samplePlan({ pockets }))

test('Joji hisses about the pocket that ran over the most', () => {
  const bensin = samplePocket('Bensin', { allocated: 100_000, spent: 110_000 })
  expect(newsOf(makan, bensin, jajan(150_000))).toEqual({
    mood: 'hissing',
    words: 'Hsss, Jajan lebih Rp50.000.',
    pocket: 'Jajan',
  })
})

test('Joji glares when a pocket is nearly empty', () => {
  expect(newsOf(makan, jajan(90_000))).toMatchObject({
    mood: 'stern',
    words: 'Jajan sisa Rp10.000.',
  })
})

test('Joji is content while every pocket has enough', () => {
  expect(newsOf(makan, jajan(10_000)).mood).toBe('happy')
})

test('savings and bills never make Joji angry', () => {
  const goal = samplePocket('Dana darurat', { kind: 'goal', spent: 50_000 })
  const bill = samplePocket('Internet', { kind: 'bill', allocated: 10, spent: 10 })
  expect(newsOf(goal, bill).mood).toBe('calm')
})

test('without a plan, or on the page of another pocket, Joji does not judge', () => {
  expect(readPocketNews(null)).toEqual({ mood: 'calm' })
  const plan = samplePlan({ pockets: [makan, jajan(150_000)] })
  expect(readPocketNews(plan, 'Makan').mood).toBe('happy')
})
