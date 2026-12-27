import type { PostgrestSingleResponse } from '@supabase/supabase-js'

export async function unwrap<Data>(
  request: PromiseLike<PostgrestSingleResponse<Data>>,
): Promise<Data> {
  const { data, error } = await request
  if (error) throw error
  return data
}

const PAGE_SIZE = 1000

export async function unwrapAll<Row>(
  requestPage: (from: number, to: number) => PromiseLike<PostgrestSingleResponse<Row[]>>,
): Promise<Row[]> {
  const rows: Row[] = []
  while (rows.length % PAGE_SIZE === 0) {
    const page = await unwrap(requestPage(rows.length, rows.length + PAGE_SIZE - 1))
    rows.push(...page)
    if (page.length < PAGE_SIZE) break
  }
  return rows
}
