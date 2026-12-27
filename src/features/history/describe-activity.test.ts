import { expect, test } from 'vitest'
import type { Json, Tables } from '@/lib/database.types'
import { describeActivity } from './describe-activity'

function entry(table: string, action: string, payload: Json) {
  return { table_name: table, action, payload } as Tables<'activity_log'>
}

test.each([
  [entry('recipes', 'insert', { name: 'Soto' }), 'Soto', 'Menambah resep', false],
  [
    entry('water_logs', 'insert', { amount_glasses: 1 }),
    'Menambah catatan minum',
    '',
    false,
  ],
  [
    entry('transactions', 'delete', { category: 'Belanja' }),
    'Belanja',
    'Menghapus transaksi',
    true,
  ],
  [entry('new_table', 'update', null), 'Mengubah catatan', '', false],
])('describes %o', (row, title, detail, isShared) => {
  expect(describeActivity(row)).toEqual({ title, detail, isShared })
})
