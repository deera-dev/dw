import { screen, waitFor } from '@testing-library/react'
import { beforeEach, expect, test } from 'vitest'
import { recordedWrites, setSignedIn, setTables } from '@/test/fake-supabase'
import { profiles, session } from '@/test/fixtures'
import { renderApp } from '@/test/render-app'
import { SWITCHES } from '../../../supabase/functions/send-web-push/message'
import { DIRECT_KINDS, LETTER_KINDS } from './push-preferences'

beforeEach(() => {
  setTables({ profiles })
  setSignedIn(true)
})

const lastWrite = () => recordedWrites.at(-1)?.value
const mine = { profile_id: session.user.id }

test('has a switch for everything the server sends', () => {
  expect([...DIRECT_KINDS, ...LETTER_KINDS].sort()).toEqual([...SWITCHES].sort())
})

test('everything is on until one is switched off', async () => {
  const { user } = renderApp('/settings/notifications')
  const water = await screen.findByRole('checkbox', { name: /^Minum/ })
  for (const row of screen.getAllByRole('checkbox', { name: /^(?!Sembunyikan)/ })) {
    expect(row).toBeChecked()
  }
  await user.click(water)
  await waitFor(() => expect(lastWrite()).toEqual({ ...mine, muted: ['water'] }))
})

test('switches one back on, and moves the quiet hours', async () => {
  setTables({
    profiles,
    push_preferences: [
      {
        muted: ['water', 'money'],
        quiet_from: '21:00:00',
        quiet_to: '05:30:00',
        hides_amounts: true,
      },
    ],
  })
  const { user } = renderApp('/settings/notifications')
  await user.click(await screen.findByRole('checkbox', { name: /^Uang masuk/ }))
  await waitFor(() => expect(lastWrite()).toEqual({ ...mine, muted: ['water'] }))
  const from = screen.getByLabelText('Mulai')
  expect(from).toHaveValue('21:00')
  expect(screen.getByRole('link', { name: /Open-Meteo/ })).toHaveAttribute(
    'href',
    'https://open-meteo.com/',
  )
  await user.clear(from)
  await user.type(from, '22:30')
  await user.tab()
  await waitFor(() => expect(lastWrite()).toEqual({ ...mine, quiet_from: '22:30' }))
})
