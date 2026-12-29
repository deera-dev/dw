import { screen } from '@testing-library/react'
import { beforeEach, expect, test } from 'vitest'
import { recordedWrites, setTables } from '@/test/fake-supabase'
import { invoke, toCall, toReply } from '@/test/stand-in-claude'
import { errand } from '../change/sample-records'
import { answer, ask, bodyOf, startChat, tables } from './test-support/chat'

beforeEach(startChat)

test('an errand is handed over by writing it, without Claude', async () => {
  await ask('titip Wulan beli galon')
  expect(await screen.findByText('Tugas buat Wulan')).toBeVisible()
  expect(screen.getByText('Beli galon')).toBeVisible()
  expect(invoke).not.toHaveBeenCalled()
  expect(recordedWrites[0]).toMatchObject({
    table: 'errands',
    action: 'insert',
    value: { title: 'beli galon', assigned_to: 'second', due_on: null },
  })
})

test('Claude can hand one over and look up what is open', async () => {
  setTables({ ...tables, errands: [errand('tax', 'Urus pajak')] })
  const quote = 'suruh yayang urus gas'
  invoke.mockResolvedValueOnce(toCall('errands', {})).mockResolvedValueOnce(
    toReply(
      answer({
        say: [],
        items: [
          {
            kind: 'errand',
            quote,
            title: 'urus gas',
            forWhom: 'partner',
            date: '',
            time: '',
            otherTime: '',
          },
        ],
      }),
    ),
  )
  await ask(`${quote} dong kalau belum`)
  expect(await screen.findByText('Tugas buat Wulan')).toBeVisible()
  const [, , results] = bodyOf(1).messages
  expect(results.content[0].content).toContain('Urus pajak')
  expect(results.content[0].content).toContain('"askedBy":"Wulan"')
})
