import { FunctionsHttpError } from '@supabase/supabase-js'
import { screen, waitFor } from '@testing-library/react'
import { beforeEach, expect, test, vi } from 'vitest'
import type { NoteItem } from '@/features/capture/note-answer'
import { addDays, toDateKey } from '@/shared/local-date'
import {
  fakeSupabase,
  recordedCalls,
  recordedWrites,
  setSignedIn,
  setTables,
} from '@/test/fake-supabase'
import { profiles } from '@/test/fixtures'
import { renderApp } from '@/test/render-app'

vi.mock('@/features/capture/ai-switch', () => ({ isAiInstalled: true }))

const today = toDateKey(new Date())
const invoke = vi.fn()

beforeEach(() => {
  invoke.mockReset()
  Object.assign(fakeSupabase, { functions: { invoke } })
  setTables({
    profiles,
    accounts: [{ id: 'bank', name: 'BCA', type: 'bank', initial_balance: 0 }],
    record_money_entry: { entry_id: 'entry', status: 'recorded' },
  })
  setSignedIn(true)
})

const answerWith = (...items: NoteItem[]) =>
  invoke.mockResolvedValue({ data: { items }, error: null })

async function write(note: string) {
  const { user } = renderApp()
  await screen.findByRole('region', { name: 'Denny' })
  await user.type(screen.getByLabelText('Catat apa aja'), `${note}{Enter}`)
  return user
}

const lunch = {
  kind: 'money',
  quote: 'makan sama Wulan 150 ribu pakai ovo',
  direction: 'out',
  amount: 150_000,
  label: 'makan sama Wulan',
  account: 'ovo',
  date: today,
} as const satisfies NoteItem

test('a clear note never leaves the phone', async () => {
  await write('minum 2 gelas')
  expect(await screen.findByText(/^Tersimpan/)).toBeVisible()
  expect(invoke).not.toHaveBeenCalled()
})

test('only the note, the time and two names are sent', async () => {
  answerWith(lunch)
  await write(lunch.quote)
  await screen.findByRole('dialog')
  const [name, options] = invoke.mock.calls[0] ?? []
  expect(name).toBe('file-note')
  expect(options.body).toEqual({
    note: lunch.quote,
    now: expect.stringMatching(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/),
    writer: 'Denny',
    partner: 'Wulan',
  })
})

test('an account that DW does not know has to be picked', async () => {
  answerWith(lunch)
  const user = await write(lunch.quote)
  await user.click(await screen.findByRole('button', { name: 'Simpan' }))
  expect(await screen.findByRole('alert')).toHaveTextContent('Pilih akun.')
  await user.click(screen.getByRole('radio', { name: 'BCA' }))
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  expect(await screen.findByText(/^Tersimpan/)).toBeVisible()
  const saved = recordedCalls.find(({ name }) => name === 'record_money_entry')
  expect(saved?.args).toMatchObject({
    p_entry: { account_id: 'bank', amount: 150_000 },
  })
})

test('what was not placed becomes a plain note', async () => {
  answerWith(
    {
      kind: 'meal',
      quote: 'besok malam sayur asem',
      meal: 'malam',
      menu: 'sayur asem',
      date: addDays(today, 1),
    },
    { kind: 'unplaced', quote: 'hapus transaksi bensin' },
  )
  await write('besok malam sayur asem, hapus transaksi bensin')
  expect(await screen.findByText('Tersimpan: 2 catatan')).toBeVisible()
  expect(screen.getByLabelText('Catat apa aja')).toHaveValue('')
  expect(recordedWrites.map(({ table, action }) => `${table} ${action}`)).toEqual([
    'meal_plans insert',
    'notes insert',
  ])
  expect(recordedWrites[1]?.value).toMatchObject({
    body: 'hapus transaksi bensin',
    created_by: 'first',
  })
})

test('a menu that is already planned is never replaced', async () => {
  const from = fakeSupabase.from
  const details = 'Key (meal_date, meal_type)=(sample) already exists.'
  const spy = vi.spyOn(fakeSupabase, 'from').mockImplementation((name) => {
    if (name !== 'meal_plans') return from(name)
    const answer = { data: null, error: { code: '23505', message: 'taken', details } }
    return { ...from(name), insert: () => Promise.resolve(answer) }
  })
  const quote = 'nanti malam sayur asem'
  answerWith({ kind: 'meal', quote, meal: 'malam', menu: 'sayur asem', date: today })
  await write(quote)
  expect(await screen.findByRole('alert')).toHaveTextContent('Menu di jam itu sudah ada')
  expect(screen.queryByText(/^Tersimpan/)).toBeNull()
  spy.mockRestore()
})

const failures: [string, unknown, RegExp][] = [
  ['does not answer', new Error('timeout'), /^Disimpan di Catatan\. AI-nya/],
  [
    'has used up the day',
    new FunctionsHttpError(Response.json({ problem: 'full' }, { status: 429 })),
    /^Disimpan di Catatan\. Jatah AI/,
  ],
  [
    'refuses the request',
    new FunctionsHttpError(
      Response.json({ problem: 'refused', code: 401 }, { status: 502 }),
    ),
    /^Disimpan di Catatan\. AI-nya menolak, kodenya 401\.$/,
  ],
]

test.each(failures)(
  'when the AI %s the note is saved as it is',
  async (_name, error, words) => {
    invoke.mockResolvedValue({ data: null, error })
    const user = await write('tadi ketemu teman lama')
    expect(await screen.findByText(words)).toBeVisible()
    expect(recordedWrites[0]).toMatchObject({
      table: 'notes',
      value: { body: 'tadi ketemu teman lama' },
    })
    await user.click(screen.getByRole('button', { name: 'Batalkan' }))
    await waitFor(() => expect(recordedWrites[1]?.action).toBe('delete'))
  },
)
