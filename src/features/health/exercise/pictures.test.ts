import { readdirSync } from 'node:fs'
import { expect, test } from 'vitest'
import { frameAt, type PictureId, pictures, readPicture } from './pictures'

test('goes to the last frame and back', () => {
  expect([0, 1, 2, 3, 4, 5].map((step) => frameAt(step, 3))).toEqual([0, 1, 2, 1, 0, 1])
  expect([0, 1, 2, 3].map((step) => frameAt(step, 2))).toEqual([0, 1, 0, 1])
  expect(frameAt(7, 1)).toBe(0)
})

test('has a file for every frame, and no file that nobody uses', () => {
  const expected = Object.keys(pictures).flatMap(
    (id) => readPicture(id as PictureId).addresses,
  )
  const files = readdirSync('public/moves')
    .filter((name) => name.endsWith('.svg'))
    .map((name) => `/moves/${name}`)
  expect(files.sort()).toEqual(expected.sort())
})
