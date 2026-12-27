import type { PostgrestSingleResponse } from '@supabase/supabase-js'
import { expect, test, vi } from 'vitest'
import { unwrap, unwrapAll } from './request'

const answer = (data: unknown, error: unknown = null) =>
  Promise.resolve({ data, error } as PostgrestSingleResponse<number[]>)

test('throws what the server refuses', async () => {
  await expect(unwrap(answer(null, { code: '42501' }))).rejects.toEqual({ code: '42501' })
})

test.each([0, 999, 1000, 2500])('reads all %i rows, page by page', async (total) => {
  const all = Array.from({ length: total }, (_, index) => index)
  const readPage = vi.fn((from: number, to: number) => answer(all.slice(from, to + 1)))
  await expect(unwrapAll(readPage)).resolves.toEqual(all)
  expect(readPage).toHaveBeenCalledTimes(Math.floor(total / 1000) + 1)
})
