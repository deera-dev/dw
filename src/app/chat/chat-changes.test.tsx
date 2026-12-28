import { screen, waitFor } from '@testing-library/react'
import { beforeEach, expect, test } from 'vitest'
import { addDays, toIso } from '@/shared/local-date'
import { recordedWrites, setTables } from '@/test/fake-supabase'
import { invoke, toReply } from '@/test/stand-in-claude'
import { reminder } from '../change/sample-records'
import { answer, ask, startChat, tables, today } from './test-support/chat'

const later = addDays(today, 5)
const evenLater = addDays(today, 9)
const visit = reminder('visit', 'Kontrol dokter', later, '09:00')

beforeEach(startChat)

test('a reminder is moved without asking Claude and can be put back', async () => {
  setTables({ ...tables, reminders: [visit] })
  const user = await ask('undur dokter 2 hari')
  await screen.findByText('Siap, udah aku ubah.')
  expect(screen.getByText('Kontrol dokter')).toBeVisible()
  expect(screen.getByText('Tersimpan')).toBeVisible()
  expect(invoke).not.toHaveBeenCalled()
  expect(recordedWrites).toEqual([
    {
      table: 'reminders',
      action: 'update',
      value: { start_at: toIso(addDays(later, 2), '09:00') },
    },
  ])
  await user.click(screen.getByRole('button', { name: 'Batalkan' }))
  expect(await screen.findByText('Dibatalkan')).toBeVisible()
  expect(recordedWrites[1]?.value).toEqual({ start_at: visit.start_at })
})

test('when several fit, nothing changes before one is pressed', async () => {
  setTables({
    ...tables,
    reminders: [
      reminder('office', 'Arisan kantor', later, '10:00'),
      reminder('street', 'Arisan RT', evenLater, '19:00'),
    ],
  })
  const user = await ask('batalin arisan')
  await screen.findByText('Yang mana?')
  expect(recordedWrites).toHaveLength(0)
  await user.click(screen.getByRole('button', { name: /Arisan RT/ }))
  expect(await screen.findByText('Tersimpan')).toBeVisible()
  expect(recordedWrites).toEqual([
    { table: 'reminders', action: 'update', value: { is_active: false } },
  ])
})

test('Claude names the record and the app changes it', async () => {
  setTables({ ...tables, reminders: [visit] })
  invoke.mockResolvedValue(
    toReply(
      answer({
        say: [],
        changes: [
          {
            action: 'change',
            kind: 'reminder',
            what: 'Kontrol dokter',
            meal: 'none',
            onDay: later,
            toDate: evenLater,
            toTime: '10:00',
            otherTime: '22:00',
            toTitle: '',
          },
        ],
      }),
    ),
  )
  await ask('eh yang periksa itu mending minggu depannya aja, jam sepuluhan')
  await screen.findByText('Siap, udah aku ubah.')
  await waitFor(() =>
    expect(recordedWrites[0]?.value).toEqual({ start_at: toIso(evenLater, '10:00') }),
  )
})

test('a menu that was not there yet is added', async () => {
  await ask('ganti menu malam ini jadi soto')
  await screen.findByText('Siap, udah aku simpan.')
  expect(recordedWrites[0]).toMatchObject({
    table: 'meal_plans',
    action: 'insert',
    value: { meal_date: today, meal_type: 'malam', menu_description: 'soto' },
  })
})

test('an unknown name that Claude cannot place either changes nothing', async () => {
  invoke.mockResolvedValue(
    toReply(answer({ say: ['Futsalnya nggak ada di jadwal kalian.'] })),
  )
  await ask('batalin futsal')
  expect(await screen.findByText('Futsalnya nggak ada di jadwal kalian.')).toBeVisible()
  expect(recordedWrites).toHaveLength(0)
})
