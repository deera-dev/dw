import type { PostgrestSingleResponse } from '@supabase/supabase-js'

export async function unwrap<Data>(
  request: PromiseLike<PostgrestSingleResponse<Data>>,
): Promise<Data> {
  const { data, error } = await request
  if (error) throw error
  return data
}
