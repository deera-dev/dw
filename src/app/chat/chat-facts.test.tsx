import { screen, waitFor } from '@testing-library/react'
import { beforeEach, expect, test } from 'vitest'
import { recordedWrites, setTables } from '@/test/fake-supabase'
import { invoke } from '@/test/stand-in-claude'
import { fact } from '../change/sample-records'
import { ask, startChat, tables, today } from './test-support/chat'

beforeEach(startChat)

test('a size is kept and answered without Claude', async () => {
  const kept = { kind: 'size', detail: '38' } as const
  setTables({ ...tables, household_facts: [fact('one', 'Ukuran sepatu Wulan', kept)] })
  await ask('ukuran sepatu Wulan berapa?')
  expect(await screen.findByText('38.')).toBeVisible()
  expect(invoke).not.toHaveBeenCalled()
})

test('the same thing is updated instead of kept twice, and can be taken back', async () => {
  const before = { due_on: '2026-01-05', last_done_on: '2025-10-05' }
  setTables({ ...tables, household_facts: [fact('one', 'Servis AC', before)] })
  const user = await ask('udah servis ac hari ini')
  await user.click(await screen.findByRole('button', { name: 'Batalkan' }))
  await waitFor(() => expect(recordedWrites).toHaveLength(2))
  expect(recordedWrites[0]).toMatchObject({
    table: 'household_facts',
    action: 'update',
    value: { last_done_on: today, repeat_months: 3 },
  })
  expect(recordedWrites[1]?.value).toMatchObject(before)
})

test('a secret is neither shown, kept, nor sent', async () => {
  await ask('nomor ktp contoh 3171234567890001')
  expect(await screen.findByText(/nggak nyimpen/)).toBeVisible()
  expect(screen.queryByText(/3171/)).toBeNull()
  expect(JSON.stringify(localStorage)).not.toContain('3171')
  expect(invoke).not.toHaveBeenCalled()
  expect(recordedWrites).toEqual([])
})
