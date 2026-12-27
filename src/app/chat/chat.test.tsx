import { FunctionsHttpError } from '@supabase/supabase-js'
import { screen } from '@testing-library/react'
import { beforeEach, expect, test } from 'vitest'
import { addDays } from '@/shared/local-date'
import { recordedWrites, setTables } from '@/test/fake-supabase'
import { invoke, toCall, toReply } from '@/test/stand-in-claude'
import { answer, ask, bodyOf, startChat, tables, today } from './test-support/chat'

const tomorrow = addDays(today, 1)

beforeEach(startChat)

test('a question is answered from the records that it needs', async () => {
  setTables({
    ...tables,
    f_upcoming_reminders: [
      {
        reminder_id: 'internet',
        title: 'Bayar internet',
        category: 'tagihan',
        occurs_at: `${tomorrow}T09:00:00`,
      },
    ],
  })
  invoke
    .mockResolvedValueOnce(toCall('schedule', { from: tomorrow, to: tomorrow }))
    .mockResolvedValueOnce(
      toReply(
        answer({
          say: ['Besok ada satu.'],
          rows: [{ label: '09.00', value: 'Bayar internet' }],
        }),
      ),
    )
  await ask('besok aku harus ngapain aja?')
  expect(await screen.findByText('Besok ada satu.')).toBeVisible()
  expect(screen.getByText('Bayar internet')).toBeVisible()
  expect(screen.getByText('Jejen')).toBeVisible()

  const [first, reply, results] = bodyOf(1).messages
  expect(first).toEqual(bodyOf(0).messages[0])
  expect(reply.content[0]).toMatchObject({ type: 'thinking', signature: 'sample' })
  expect(results.content[0]).toMatchObject({ tool_use_id: 'call-schedule' })
  expect(results.content[0].content).toContain('Bayar internet')
})

test('nothing of the records is sent along with the question', async () => {
  invoke.mockResolvedValue(toReply(answer({ say: ['Halo juga.'] })))
  await ask('halo kalian lagi apa')
  await screen.findByText('Halo juga.')
  const { task, messages } = bodyOf(0)
  expect(task).toBe('chat')
  expect(messages).toHaveLength(1)
  const [opening, question] = messages[0].content
  expect(opening.cache_control).toEqual({ type: 'ephemeral' })
  expect(question.text).toContain('<writer>Denny</writer>')
  expect(question.text).toContain('halo kalian lagi apa')
  expect(JSON.stringify(messages)).not.toContain('BCA')
})

test('a figure that is not in the records is never shown', async () => {
  invoke.mockResolvedValue(toReply(answer({ say: ['Totalnya Rp870.000.'] })))
  const user = await ask('minggu ini habis berapa buat jajan?')
  expect(await screen.findByText(/Ada angka di jawabanku/)).toBeVisible()
  expect(screen.queryByText(/870/)).toBeNull()
  invoke.mockResolvedValue(toReply(answer({ say: ['Belum ada catatannya.'] })))
  await user.click(screen.getByRole('button', { name: 'Coba lagi' }))
  expect(await screen.findByText('Belum ada catatannya.')).toBeVisible()
  expect(screen.queryByText(/Ada angka/)).toBeNull()
})

const failures: [string, unknown, RegExp][] = [
  ['does not answer', new Error('timeout'), /tidak bisa dihubungi/],
  [
    'has used up the day',
    new FunctionsHttpError(Response.json({ problem: 'full' }, { status: 429 })),
    /^Jatah tanya/,
  ],
  [
    'refuses the key',
    new FunctionsHttpError(
      Response.json({ problem: 'refused', code: 401 }, { status: 502 }),
    ),
    /^Kunci Claude di Supabase ditolak, kodenya 401/,
  ],
  [
    'is not paid',
    new FunctionsHttpError(
      Response.json({ problem: 'refused', code: 400 }, { status: 502 }),
    ),
    /kodenya 400\. Biasanya batas bulanan/,
  ],
]

test.each(failures)(
  'when Claude %s the words can be kept',
  async (_name, error, said) => {
    invoke.mockResolvedValue({ data: null, error })
    const user = await ask('tadi ketemu teman lama')
    expect(await screen.findByText(said)).toBeVisible()
    await user.click(screen.getByRole('button', { name: 'Simpan di Catatan' }))
    expect(await screen.findByText('Tersimpan')).toBeVisible()
    expect(recordedWrites[0]).toMatchObject({
      table: 'notes',
      value: { body: 'tadi ketemu teman lama' },
    })
  },
)
